'use client';

import { createContext, useContext } from 'react';

// { me: { user, can, cmsUrl }, go(href), setDirty(bool) } — provided by StaffShell to every /staff page.
export const StaffContext = createContext(null);

export const useStaff = () => useContext(StaffContext);

// What this person may do with one content type, e.g. can('api::product.product').publish
export const useCan = (uid) => useContext(StaffContext)?.me.can?.[uid] ?? {};
