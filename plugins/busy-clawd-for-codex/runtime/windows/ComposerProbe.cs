// UI Automation calls may block while Chromium is busy. Keep them off the
// Electron thread, with a single in-flight request on the inherited pipes.
// Only read control roles, hierarchy and physical bounds. No Name or Value.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Automation;
using System.Web.Script.Serialization;

static class ComposerProbe {
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out int pid);
    [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr context);

    static readonly TreeWalker Raw = TreeWalker.RawViewWalker;
    static readonly Condition Editors = new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Edit);
    static readonly Stopwatch Clock = Stopwatch.StartNew();
    static IntPtr lastWindow;
    static AutomationElement root, editor;
    static long nextSearch;
    static double scale;
    static Rect window;

    static bool Foreground(IntPtr hwnd, int pid) {
        int owner;
        return hwnd == GetForegroundWindow() && GetWindowThreadProcessId(hwnd, out owner) != 0 && owner == pid;
    }

    static bool NearBottom(Rect r) {
        return !r.IsEmpty && r.Height >= 8*scale && r.Width < window.Width &&
            r.Top >= window.Top+35*scale && r.Bottom <= window.Bottom+2 &&
            window.Bottom-r.Bottom <= 155*scale && r.Left >= window.Left-2 && r.Right <= window.Right+2 &&
            r.Left+r.Width/2 < window.Left+window.Width*0.73;
    }

    static string Role(ControlType type) {
        if (type == ControlType.Button || type == ControlType.SplitButton) return "button";
        if (type == ControlType.Group || type == ControlType.Pane || type == ControlType.Custom) return "group";
        if (type == ControlType.Image) return "image";
        if (type == ControlType.Text) return "text";
        return null;
    }

    static int[] Bounds(Rect r) {
        return new int[]{(int)r.X,(int)r.Y,(int)r.Width,(int)r.Height};
    }

    // Look only in siblings of the edit group, never through the conversation.
    // A timer, file strip, queued action or question must belong to this footer.
    static void Adjacent(AutomationElement node, Rect field, List<object> near, int depth, ref int budget) {
        if (node == null || --budget < 0) return;
        var r = node.Current.BoundingRectangle;
        if (r.IsEmpty || r.Height < 4*scale || r.Top >= field.Top || r.Bottom < field.Top-500*scale ||
            r.Height > window.Height*0.66 || r.Right < field.Left-100*scale || r.Left > field.Right+100*scale) return;
        var role = Role(node.Current.ControlType);
        if (role != null) near.Add(new {role, rect=Bounds(r)});
        if (depth >= 5 || role != "group" || r.Height > 180*scale) return;
        for (var child=Raw.GetFirstChild(node); child!=null && budget>0; child=Raw.GetNextSibling(child))
            Adjacent(child,field,near,depth+1,ref budget);
    }

    static object Read(AutomationElement candidate) {
        var field = candidate.Current.BoundingRectangle;
        if (!NearBottom(field) || candidate.Current.IsOffscreen) return null;
        var groups = new List<int[]>();
        var near = new List<object>();
        int budget = 32;
        var current = candidate;
        for (int i=0; i<10; i++) {
            var parent = Raw.GetParent(current);
            if (parent == null) break;
            var r = parent.Current.BoundingRectangle;
            if (!r.IsEmpty && (r.Height > Math.Max(150*scale,window.Height*0.72) || r.Width >= window.Width-4*scale)) break;
            if (groups.Count>0 && budget>0) {
                var sibling = Raw.GetPreviousSibling(current);
                for (int j=0; j<3 && sibling!=null && budget>0; j++) {
                    Adjacent(sibling,field,near,0,ref budget);
                    sibling=Raw.GetPreviousSibling(sibling);
                }
                Adjacent(Raw.GetNextSibling(current),field,near,0,ref budget);
            }
            if (!r.IsEmpty && Role(parent.Current.ControlType)=="group" && r.Width>=175*scale &&
                r.Height>=32*scale && window.Bottom-r.Bottom<=50*scale && window.Bottom-r.Bottom>=2*scale)
                groups.Add(Bounds(r));
            if (!r.IsEmpty && r.Bottom >= window.Bottom-2*scale) break;
            current = parent;
        }
        if (groups.Count==0 && field.Width<110*scale) return null;
        return new {window=Bounds(window), field=Bounds(field), groups, near};
    }

    static object Measure(IntPtr hwnd, int pid) {
        if (!Foreground(hwnd,pid)) return null;
        if (lastWindow!=hwnd || root==null) {
            lastWindow=hwnd;
            root=AutomationElement.FromHandle(hwnd);
            editor=null;
            nextSearch=0;
        }
        window=root.Current.BoundingRectangle;
        scale=Math.Max(1,GetDpiForWindow(hwnd)/96.0);
        if (window.IsEmpty) return null;
        if (editor!=null) {
            var result=Read(editor);
            if (result!=null) return result;
            editor=null;
        }
        // A fresh Chromium accessibility tree can take a few frames to appear.
        if (Clock.ElapsedMilliseconds < nextSearch) return null;
        nextSearch=Clock.ElapsedMilliseconds+400;
        foreach (AutomationElement candidate in root.FindAll(TreeScope.Descendants,Editors)) {
            var result=Read(candidate);
            if (result==null) continue;
            editor=candidate;
            return result;
        }
        return null;
    }

    [MTAThread]
    static void Main() {
        SetProcessDpiAwarenessContext((IntPtr)(-4));
        var json=new JavaScriptSerializer();
        string line;
        while ((line=Console.ReadLine())!=null) {
            object result=null;
            try {
                var args=line.Split(' ');
                var hwnd=new IntPtr(long.Parse(args[0]));
                var pid=int.Parse(args[1]);
                result=Measure(hwnd,pid);
                if (!Foreground(hwnd,pid)) result=null;
            } catch (Exception) {
                // Window closed or reparented between calls. Discard the entire sample.
                root=editor=null;
            }
            Console.WriteLine(json.Serialize(result));
        }
    }
}
