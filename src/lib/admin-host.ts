// admin-host.ts — is this page open on the staff address (admin.attractionsbyvera.com)?
// There, nothing offers to create an account (see also src/proxy.ts).
import { useSyncExternalStore } from "react";
import { isAdminHostname } from "./admin-hostname";

export { isAdminHostname };

const subscribe = () => () => undefined;

/** True in the browser on the admin address; false while rendering on the server. */
export function useIsAdminHost(): boolean {
  return useSyncExternalStore(subscribe, () => isAdminHostname(window.location.hostname), () => false);
}
