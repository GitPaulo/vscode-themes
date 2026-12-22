declare module 'virtual:theme-state' {
  const state: import('../server/state.ts').EditorState;
  export default state;
}
