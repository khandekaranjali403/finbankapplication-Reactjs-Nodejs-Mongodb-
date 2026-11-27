import { Router } from 'express'
import User from '../models/User.js'
import requireAuth from '../middleware/requireAuth.js'

const router = Router()
router.use(requireAuth)

router.get('/profile', async (request, response, next) => {
  try {
    const user = await User.findById(request.userId).select('name email phone address')
    if (!user) return response.status(404).json({ message: 'Account not found.' })
    return response.json({ id: user.id, name: user.name, email: user.email, phone: user.phone, address: user.address })
  } catch (error) {
    return next(error)
  }
})

router.patch('/profile', async (request, response, next) => {
  try {
    const { name, phone = '', address = '' } = request.body
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      return response.status(400).json({ message: 'Name must be between 2 and 80 characters.' })
    }
    if (typeof phone !== 'string' || phone.length > 32 || typeof address !== 'string' || address.length > 200) {
      return response.status(400).json({ message: 'Phone or address is too long.' })
    }

    const user = await User.findByIdAndUpdate(
      request.userId,
      { name: name.trim(), phone: phone.trim(), address: address.trim() },
      { new: true, runValidators: true },
    ).select('name email phone address')
    if (!user) return response.status(404).json({ message: 'Account not found.' })
    return response.json({ id: user.id, name: user.name, email: user.email, phone: user.phone, address: user.address })
  } catch (error) {
    return next(error)
  }
})

router.get('/settings', async (request, response, next) => {
  try {
    const user = await User.findById(request.userId).select('theme')
    if (!user) return response.status(404).json({ message: 'Account not found.' })
    return response.json({ theme: user.theme })
  } catch (error) {
    return next(error)
  }
})

router.patch('/settings', async (request, response, next) => {
  try {
    const { theme } = request.body
    if (!['light', 'dark'].includes(theme)) {
      return response.status(400).json({ message: 'Theme must be light or dark.' })
    }
    const user = await User.findByIdAndUpdate(
      request.userId,
      { theme },
      { new: true, runValidators: true },
    ).select('theme')
    if (!user) return response.status(404).json({ message: 'Account not found.' })
    return response.json({ theme: user.theme })
  } catch (error) {
    return next(error)
  }
})

export default router
