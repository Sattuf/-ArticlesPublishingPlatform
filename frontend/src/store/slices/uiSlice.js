import { createSlice } from '@reduxjs/toolkit'

const CALM_KEY = 'calmMotion'

const loadCalm = () => {
  try {
    return localStorage.getItem(CALM_KEY) === 'true'
  } catch {
    return false
  }
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: { calm: loadCalm() },
  reducers: {
    toggleCalm: (state) => {
      state.calm = !state.calm
      try {
        localStorage.setItem(CALM_KEY, String(state.calm))
      } catch {
        // The choice still applies for this visit.
      }
    },
  },
})

export const { toggleCalm } = uiSlice.actions
export default uiSlice.reducer
