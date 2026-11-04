import prisma from './config/prisma.js';
import { ALL_RWANDA_DISTRICTS, isValidRwandaDistrict } from './constants/districts.js';
import { normalizeRwandaPhone, isValidRwandaPhone } from './utils/phone.js';
import { timesOverlap } from './utils/date.js';

async function runPhase1Verification() {
  console.log('====================================================');
  console.log(' UMURAVA PHASE 1 VERIFICATION SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, testName) {
    total++;
    if (condition) {
      console.log(` [PASS] ${testName}`);
      passed++;
    } else {
      console.error(` [FAIL] ${testName}`);
      process.exitCode = 1;
    }
  }

  // 1. Verify 30 Rwandan Districts Constant
  assert(ALL_RWANDA_DISTRICTS.length === 30, 'All 30 Rwandan administrative districts loaded');
  assert(isValidRwandaDistrict('Gasabo'), 'Gasabo is recognized as valid district');
  assert(isValidRwandaDistrict('huye'), 'Case-insensitive check for Huye passes');
  assert(!isValidRwandaDistrict('Nairobi'), 'Non-Rwandan location correctly rejected');

  // 2. Verify Rwandan Phone Number Normalization
  assert(normalizeRwandaPhone('0788123456') === '+250788123456', 'Local 0788... normalized to +250788123456');
  assert(normalizeRwandaPhone('+250791234567') === '+250791234567', 'International +25079... preserved');
  assert(isValidRwandaPhone('0720000000'), 'Airtel Rwanda 072 prefix valid');
  assert(!isValidRwandaPhone('0888123456'), 'Invalid prefix rejected');

  // 3. Verify Overlap Calculation Logic
  assert(timesOverlap('08:00', '11:00', '10:00', '12:00') === true, 'Overlapping slots detected');
  assert(timesOverlap('08:00', '10:00', '10:00', '12:00') === false, 'Adjacent non-overlapping slots allowed');

  // 4. Verify Database Records via Prisma ORM
  const categoryCount = await prisma.category.count();
  assert(categoryCount === 7, `7 Rwandan Artisan Categories seeded (Found: ${categoryCount})`);

  const adminUser = await prisma.user.findUnique({
    where: { email: 'admin@umurava.rw' },
  });
  assert(adminUser !== null && adminUser.role === 'ADMIN', 'Admin user found with ADMIN role');

  const artisans = await prisma.user.findMany({
    where: { role: 'ARTISAN' },
    include: {
      artisanProfile: {
        include: {
          category: true,
          portfolioImages: true,
          availabilitySlots: true,
        },
      },
    },
  });
  assert(artisans.length >= 5, `Seeded Artisans verified (Found: ${artisans.length})`);
  
  const approvedArtisan = artisans.find((a) => a.artisanProfile?.verificationStatus === 'APPROVED');
  assert(approvedArtisan !== undefined, 'Approved artisan profile exists');
  assert(approvedArtisan.artisanProfile.startingPrice > 0, 'Starting price stored in RWF as integer');
  assert(approvedArtisan.artisanProfile.portfolioImages.length > 0, 'Artisan has portfolio images linked');
  assert(approvedArtisan.artisanProfile.availabilitySlots.length > 0, 'Artisan has availability slots linked');

  const pendingArtisan = artisans.find((a) => a.artisanProfile?.verificationStatus === 'PENDING');
  assert(pendingArtisan !== undefined, 'Pending artisan exists for testing Admin approval workflow');

  const clients = await prisma.user.findMany({
    where: { role: 'CLIENT' },
  });
  assert(clients.length >= 3, `Seeded Clients verified (Found: ${clients.length})`);

  console.log('\n====================================================');
  console.log(` SUMMARY: ${passed}/${total} TESTS PASSED`);
  console.log('====================================================\n');

  await prisma.$disconnect();
}

runPhase1Verification().catch(async (e) => {
  console.error('Fatal error during verification:', e);
  await prisma.$disconnect();
  process.exit(1);
});
