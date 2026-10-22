'use client';

import { useEffect, useState } from 'react';
import { cms } from './cmsApi';

// Field definitions come from Strapi, so a field added or reordered there shows up in the editor automatically.
let shared = null; // { types, components } for every manageable content type
const configs = new Map(); // uid -> configuration (layouts, labels, settings)

async function loadShared() {
  if (!shared) {
    shared = (async () => {
      const [types, components] = await Promise.all([cms('content-manager/content-types'), cms('content-manager/components')]);
      if (!types.ok || !components.ok) throw new Error('schema');
      return {
        types: Object.fromEntries(types.data.data.map((t) => [t.uid, t])),
        components: Object.fromEntries(components.data.data.map((c) => [c.uid, c])),
      };
    })().catch((error) => {
      shared = null;
      throw error;
    });
  }
  return shared;
}

async function loadConfig(uid) {
  if (!configs.has(uid)) {
    const result = await cms(`content-manager/content-types/${uid}/configuration`);
    if (!result.ok) throw new Error('config');
    configs.set(uid, result.data.data);
  }
  return configs.get(uid);
}

const HIDDEN = new Set(['id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt', 'createdBy', 'updatedBy', 'locale', 'localizations']);

// Field names in the order Strapi's "Configure the view" lays them out.
function orderedFields(attributes, layouts) {
  const fromLayout = (layouts?.edit ?? []).flat().map((f) => f.name);
  const rest = Object.keys(attributes);
  return [...new Set([...fromLayout, ...rest])].filter((name) => attributes[name] && !HIDDEN.has(name) && attributes[name].type !== 'relation');
}

// { status: 'loading' | 'ready' | 'error', schema }
//   schema = { uid, kind, attributes, fields, settings, metadatas, components: { uid: { attributes, fields, metadatas } } }
export function useSchema(uid) {
  const [state, setState] = useState({ status: 'loading', schema: null });

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading', schema: null });
    Promise.all([loadShared(), loadConfig(uid)])
      .then(([{ types, components }, config]) => {
        if (cancelled) return;
        const type = types[uid];
        if (!type) throw new Error('type');
        const withLayout = {};
        for (const [name, comp] of Object.entries(components)) {
          const layout = config.components?.[name];
          withLayout[name] = {
            attributes: comp.attributes,
            fields: orderedFields(comp.attributes, layout?.layouts),
            metadatas: layout?.metadatas ?? {},
          };
        }
        setState({
          status: 'ready',
          schema: {
            uid,
            kind: type.kind,
            attributes: type.attributes,
            fields: orderedFields(type.attributes, config.contentType.layouts),
            settings: config.contentType.settings,
            metadatas: config.contentType.metadatas,
            components: withLayout,
          },
        });
      })
      .catch(() => !cancelled && setState({ status: 'error', schema: null }));
    return () => {
      cancelled = true;
    };
  }, [uid]);

  return state;
}
