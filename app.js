import { initState } from './utils/state'

App({
  globalData: {
    state: null
  },

  onCreate() {
    try {
      this.globalData.state = initState()
    } catch (e) {}
  },

  onDestroy() {}
})
