import { initState } from './utils/state'

App({
  globalData: {
    state: null
  },

  onCreate() {
    this.globalData.state = initState()
  },

  onDestroy() {}
})
