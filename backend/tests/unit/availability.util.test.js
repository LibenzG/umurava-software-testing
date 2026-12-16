import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { assertSafeTestEnvironment } from '../helpers/testDbGuard.js';
import {
  timeToMinutes,
  minutesToTime,
  computeFreeWindows,
  generateBookableSlots,
} from '../../src/utils/availability.js';

assertSafeTestEnvironment();

describe('UT-002 & UT-004: Availability Window Subtraction & Slot Generator (utils/availability.js)', () => {
  describe('timeToMinutes() & minutesToTime()', () => {
    it('converts boundary and mid-day HH:mm times accurately both ways', () => {
      assert.equal(timeToMinutes('00:00'), 0);
      assert.equal(timeToMinutes('08:30'), 510);
      assert.equal(timeToMinutes('23:59'), 1439);

      assert.equal(minutesToTime(0), '00:00');
      assert.equal(minutesToTime(65), '01:05');
      assert.equal(minutesToTime(510), '08:30');
      assert.equal(minutesToTime(1439), '23:59');
    });
  });

  describe('computeFreeWindows() — White-Box Branch Coverage of All 5 Interval Topologies', () => {
    it('returns unchanged working window when bookedIntervals is empty', () => {
      const free = computeFreeWindows([{ startTime: '08:00', endTime: '17:00' }], []);
      assert.deepEqual(free, [{ startTime: '08:00', endTime: '17:00' }]);
    });

    it('preserves working window when bookings are strictly before, after, or adjacent (no overlap branch)', () => {
      const free = computeFreeWindows(
        [{ startTime: '10:00', endTime: '14:00' }],
        [
          { startTime: '08:00', endTime: '10:00' }, // adjacent before
          { startTime: '14:00', endTime: '16:00' }, // adjacent after
        ]
      );
      assert.deepEqual(free, [{ startTime: '10:00', endTime: '14:00' }]);
    });

    it('removes entire working window when booking fully engulfs it (exact or wider)', () => {
      assert.deepEqual(
        computeFreeWindows(
          [{ startTime: '09:00', endTime: '12:00' }],
          [{ startTime: '09:00', endTime: '12:00' }]
        ),
        []
      );
      assert.deepEqual(
        computeFreeWindows(
          [{ startTime: '09:00', endTime: '12:00' }],
          [{ startTime: '08:00', endTime: '13:00' }]
        ),
        []
      );
    });

    it('left-trims working window when booking overlaps start boundary', () => {
      const free = computeFreeWindows(
        [{ startTime: '08:00', endTime: '17:00' }],
        [{ startTime: '07:00', endTime: '10:30' }]
      );
      assert.deepEqual(free, [{ startTime: '10:30', endTime: '17:00' }]);
    });

    it('right-trims working window when booking overlaps end boundary', () => {
      const free = computeFreeWindows(
        [{ startTime: '08:00', endTime: '17:00' }],
        [{ startTime: '15:00', endTime: '18:00' }]
      );
      assert.deepEqual(free, [{ startTime: '08:00', endTime: '15:00' }]);
    });

    it('splits working window into two free intervals for interior booking and handles unsorted multiple bookings', () => {
      const free = computeFreeWindows(
        [{ startTime: '08:00', endTime: '17:00' }],
        [
          { startTime: '14:00', endTime: '15:30' },
          { startTime: '10:00', endTime: '12:00' },
        ]
      );
      assert.deepEqual(free, [
        { startTime: '08:00', endTime: '10:00' },
        { startTime: '12:00', endTime: '14:00' },
        { startTime: '15:30', endTime: '17:00' },
      ]);
    });

    it('sorts and subtracts cleanly across multiple disjoint working windows', () => {
      const free = computeFreeWindows(
        [
          { startTime: '14:00', endTime: '17:00' },
          { startTime: '08:00', endTime: '12:00' },
        ],
        [{ startTime: '09:00', endTime: '10:00' }]
      );
      assert.deepEqual(free, [
        { startTime: '08:00', endTime: '09:00' },
        { startTime: '10:00', endTime: '12:00' },
        { startTime: '14:00', endTime: '17:00' },
      ]);
    });
  });

  describe('generateBookableSlots()', () => {
    it('generates default 60-minute start times for free windows', () => {
      const slots = generateBookableSlots([
        { startTime: '08:00', endTime: '10:00' },
        { startTime: '12:00', endTime: '13:30' },
      ]);
      assert.deepEqual(slots, ['08:00', '09:00', '12:00']);
    });

    it('supports custom 30-minute slot duration and excludes windows shorter than slot duration', () => {
      const slots30 = generateBookableSlots([{ startTime: '09:00', endTime: '10:30' }], 30);
      assert.deepEqual(slots30, ['09:00', '09:30', '10:00']);

      const tooShort = generateBookableSlots([{ startTime: '09:00', endTime: '09:45' }], 60);
      assert.deepEqual(tooShort, []);
    });
  });
});
