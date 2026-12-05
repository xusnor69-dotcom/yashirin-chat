import type { Access, CollectionConfig } from 'payload'

const isAppUser: Access = ({ req }) => req.user?.collection === 'users'
const isSelf: Access = ({ req }) => {
  if (req.user?.collection !== 'users') return false
  return { id: { equals: req.user.id } }
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  access: {
    create: () => false,
    delete: () => false,
    read: isAppUser,
    update: isSelf,
  },
  admin: {
    group: 'Maxfiy Chat',
    useAsTitle: 'displayName',
  },
  fields: [
    { name: 'displayName', type: 'text', required: true },
    { name: 'handle', type: 'text', required: true, unique: true, index: true },
    { name: 'lastActive', type: 'date', admin: { position: 'sidebar' } },
  ],
  versions: false,
}
