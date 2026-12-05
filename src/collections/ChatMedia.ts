import type { Access, CollectionConfig } from 'payload'

const isAppUser: Access = ({ req }) => req.user?.collection === 'users'
const isOwner: Access = ({ req }) => {
  if (req.user?.collection !== 'users') return false
  return { owner: { equals: req.user.id } }
}

export const ChatMedia: CollectionConfig = {
  slug: 'chat-media',
  access: {
    create: isAppUser,
    delete: isOwner,
    read: isAppUser,
    update: isOwner,
  },
  admin: {
    group: 'Maxfiy Chat',
    useAsTitle: 'alt',
  },
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create' && req.user?.collection === 'users') {
          data.owner = req.user.id
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'alt', type: 'text', required: true },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      access: { create: () => false, update: () => false },
    },
  ],
  upload: {
    mimeTypes: ['image/*', 'audio/*', 'video/*'],
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, no-store')
      return headers
    },
  },
}
