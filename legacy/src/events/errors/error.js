import { logger } from '../../core/logger.js'

export default (error) => logger.error({ error }, 'Discord client error')
