// Structural input used by the supplied drawing package. No client runtime dependency.
declare module 'claude-code' {
  export interface ClientPointerEvent {
    type: string
    button: string
    x: number
    y: number
    fine?: {x:number,y:number}
  }
}
