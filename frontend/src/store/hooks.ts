import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from './store'
import type { CurrentUser } from '../types/models'

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()

/** The signed-in user, or null for visitors. */
export const useCurrentUser = (): CurrentUser | null =>
  useAppSelector((state) => (state.auth as { user: CurrentUser | null }).user)
