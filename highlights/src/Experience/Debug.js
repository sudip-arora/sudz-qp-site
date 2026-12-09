// The demo's Tweakpane debug panel (Codrops, MIT) is left out of the production bundle. This keeps the same calls so the other files are unchanged;
// every one of them does nothing and no panel library is shipped.
class Debug {
  init() {
    return null
  }

  setVisible() {}

  getFolder() {
    return null
  }

  addBinding() {
    return null
  }

  dispose() {}
}

export { Debug }
