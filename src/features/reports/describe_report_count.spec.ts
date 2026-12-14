import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { describeReportCount } from './describe_report_count.ts'

describe('describeReportCount', () => {
	test('intitulés', () => {
		assert.equal(describeReportCount(1).fieldName, '1er signalement')
		assert.equal(describeReportCount(2).fieldName, '2nd signalement')
		assert.equal(describeReportCount(3).fieldName, '3ème signalement')
		assert.equal(describeReportCount(4).fieldName, '4ème signalement')
	})

	test('couleurs', () => {
		assert.equal(describeReportCount(1).color, 0xffae00)
		assert.equal(describeReportCount(2).color, 0xff8200)
		assert.equal(describeReportCount(3).color, 0xff6600)
		assert.equal(describeReportCount(4).color, 0xff3200)
		assert.equal(describeReportCount(7).color, 0xff3200)
	})
})
