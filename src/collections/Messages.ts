import type { Access, CollectionConfig } from 'payload'

const isAppUser: Access = ({ req }) => req.user?.collection === 'users'

export const Messages: CollectionConfig = {
  slug: 'messages',
  access: {
    create: isAppUser,
    delete: () => false,
    read: isAppUser,
    update: () => false,
  },
  admin: {
    group: 'Maxfiy Chat',
    defaultColumns: ['sender', 'type', 'text', 'createdAt'],
    useAsTitle: 'text',
  },
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create' && req.user?.collection === 'users') {
          data.sender = req.user.id
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'sender',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'text',
      options: ['text', 'photo', 'voice', 'video'],
    },
    { name: 'text', type: 'textarea' },
    { name: 'media', type: 'upload', relationTo: 'chat-media' },
    { name: 'duration', type: 'number', min: 0 },
  ],
  timestamps: true,
  versions: false,
}
