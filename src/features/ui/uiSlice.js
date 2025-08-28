import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  pageTitle: 'Wise Sales Agent',
  subTitle: 'Home',
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setPageTitle(state, action) {
      state.pageTitle = action.payload
    },
    setSubTitle(state, action) {
      state.subTitle = action.payload
    },
  },
})

export const { setPageTitle, setSubTitle } = uiSlice.actions
export const selectPageTitle = (state) => state.ui.pageTitle
export const selectSubTitle = (state) => state.ui.subTitle

export default uiSlice.reducer


