// Lets any page's top bar open the sign-in / account sheet that lives in App.
import { createContext, useContext } from 'react'

export const AccountContext = createContext<() => void>(() => {})
export const useOpenAccount = () => useContext(AccountContext)
