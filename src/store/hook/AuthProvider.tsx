import React, {createContext, FC, ReactNode, useContext, useEffect, useMemo} from "react";
import {OidcProvider} from "./OidcProvider";
import {AuthService} from "../../service/auth.service";
import {IonSpinner} from "@ionic/react";

export const OidcAuthContext = createContext<{authService?: AuthService}>({})

export const OidcAuthProvider: FC<{authService?: AuthService, children: ReactNode}> = ({authService, children}) => {
  // reads (and refreshes, when it is about to expire) the token once at the start
  useEffect(() => {
    authService?.getToken()
  }, [])

  const value = useMemo(() => ({authService}), [authService])

  if (!authService) {
    return (
      <div className="full-screen-center">
        <IonSpinner style={{margin: "auto", height: "48px", width: "48px", color:"red"}}/>
      </div>)
  }

  return (
    <OidcAuthContext.Provider value={value}>
      <OidcProvider _userManager={authService}>
        {children}
      </OidcProvider>
    </OidcAuthContext.Provider>
  )
}


export const useTenants = () => {
  const {authService} = useContext(OidcAuthContext);
  return authService?.tenants || [];
}


export const useGroups = () : string[] | undefined => {
  const {authService} = useContext(OidcAuthContext);
  return authService?.accessGroups;
}

export const useRoles1 = () => {
  const {authService} = useContext(OidcAuthContext);
  return authService?.roles;
}

export const useUser = () => {
  const {authService} = useContext(OidcAuthContext)
  return authService
}
