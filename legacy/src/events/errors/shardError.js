import { logger } from '../../core/logger.js'

export default (error, shardId) => logger.error({ error, shardId }, 'Discord shard error')
