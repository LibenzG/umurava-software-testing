import http from 'http';
import app from './app.js';
import prisma from './config/prisma.js';

let server;
let baseUrl;

async function request(path, options = {}) {
  const url = `${baseUrl}${path}`;
  const headers = { ...options.headers };

  // Don't set application/json for FormData
  if (!(options.body instanceof FormData) && options.body && typeof options.body === 'object') {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  let data;
  try {
    data = await response.json();
  } catch (e) {
    data = null;
  }
  return { status: response.status, data };
}

async function runPhase3Tests() {
  console.log('====================================================');
  console.log(' UMURAVA PHASE 3: PROFILES, CATEGORIES & SEARCH SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, testName, detail = '') {
    total++;
    if (condition) {
      console.log(` [PASS] ${testName}`);
      passed++;
    } else {
      console.error(` [FAIL] ${testName}`);
      if (detail) console.error(`        Detail: ${detail}`);
      process.exitCode = 1;
    }
  }

  // Start temporary test server
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://localhost:${port}`;

  try {
    // 1. Get Tokens for Admin, Approved Artisan, and Client
    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@umurava.rw', password: 'Password123!' },
    });
    const adminToken = adminLogin.data.data.token;

    const artisanLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'jeanluc.habimana@umurava.rw', password: 'Password123!' },
    });
    const artisanToken = artisanLogin.data.data.token;
    const artisanUser = artisanLogin.data.data.user;

    const artisan2Login = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'divine.uwase@umurava.rw', password: 'Password123!' },
    });
    const artisan2Token = artisan2Login.data.data.token;

    const clientLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'aline.mutesi@gmail.com', password: 'Password123!' },
    });
    const clientToken = clientLogin.data.data.token;

    // 2. Categories: GET /api/categories (Public)
    const catRes = await request('/api/categories');
    assert(
      catRes.status === 200 && catRes.data.success && catRes.data.data.length >= 7,
      'GET /api/categories returns public active categories list'
    );

    // 3. Categories: Admin-only creation
    const clientCreateCat = await request('/api/categories', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clientToken}` },
      body: { name: 'HVAC Air Conditioning' },
    });
    assert(
      clientCreateCat.status === 403,
      'Client cannot create a category (HTTP 403 Forbidden)'
    );

    const adminCreateCat = await request('/api/categories', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { name: 'HVAC Air Conditioning', description: 'Heating, ventilation, and cooling' },
    });
    assert(
      adminCreateCat.status === 201 && adminCreateCat.data.success,
      'Admin can create a new category (HTTP 201 Created)'
    );
    const newCatId = adminCreateCat.data.data.id;

    // 4. Categories: Admin can update category
    const adminUpdateCat = await request(`/api/categories/${newCatId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { description: 'Updated HVAC description' },
    });
    assert(
      adminUpdateCat.status === 200 && adminUpdateCat.data.data.description === 'Updated HVAC description',
      'Admin can update an existing category'
    );

    // 5. Categories: Admin deletes unused category
    const adminDeleteCat = await request(`/api/categories/${newCatId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      adminDeleteCat.status === 200 && adminDeleteCat.data.success,
      'Admin can delete an unused category'
    );

    // 6. Categories: Deactivate instead of delete when artisans exist
    const electricalCat = catRes.data.data.find((c) => c.slug === 'electrical');
    const deleteUsedCat = await request(`/api/categories/${electricalCat.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      deleteUsedCat.status === 200 && deleteUsedCat.data.data?.isActive === false,
      'Category with active artisans is deactivated instead of hard-deleted'
    );
    // Reactivate electrical category for remaining tests
    await prisma.category.update({ where: { id: electricalCat.id }, data: { isActive: true } });

    // 7. Public Artisans Search: Unapproved Artisans Hidden
    const allArtisansRes = await request('/api/artisans');
    assert(
      allArtisansRes.status === 200 && allArtisansRes.data.success,
      'GET /api/artisans returns 200'
    );
    const artisansList = allArtisansRes.data.data.artisans;
    const pendingArtisanInList = artisansList.find(
      (a) => a.user?.fullName?.includes('Eric Nshimyumuremyi')
    );
    assert(
      pendingArtisanInList === undefined,
      'Unapproved (PENDING) artisans are hidden from public search results'
    );

    // 8. Privacy Check: National ID and Phone Never in Public List
    const hasNationalId = artisansList.some((a) => a.nationalIdNumber !== undefined);
    const hasPhone = artisansList.some((a) => a.user?.phone !== undefined);
    assert(
      !hasNationalId,
      'Privacy: National ID is never leaked in public artisan search response'
    );
    assert(
      !hasPhone,
      'Privacy: Artisan phone number is omitted from public search browsing'
    );

    // 9. Filter by Category
    const electricalFilterRes = await request('/api/artisans?category=electrical');
    assert(
      electricalFilterRes.status === 200 &&
        electricalFilterRes.data.data.artisans.every((a) => a.category?.slug === 'electrical'),
      'Filter by category slug returns only artisans matching category'
    );

    // 10. Filter by District
    const gasaboFilterRes = await request('/api/artisans?district=Gasabo');
    assert(
      gasaboFilterRes.status === 200 &&
        gasaboFilterRes.data.data.artisans.every((a) => a.district === 'Gasabo'),
      'Filter by Rwandan district (Gasabo) returns only artisans in that district'
    );

    // 11. Filter by Price Range
    const priceFilterRes = await request('/api/artisans?minPrice=10000&maxPrice=12000');
    assert(
      priceFilterRes.status === 200 &&
        priceFilterRes.data.data.artisans.every(
          (a) => a.startingPrice >= 10000 && a.startingPrice <= 12000
        ),
      'Filter by starting price range in RWF'
    );

    // 12. Filter by Minimum Rating
    const ratingFilterRes = await request('/api/artisans?minRating=4.8');
    assert(
      ratingFilterRes.status === 200 &&
        ratingFilterRes.data.data.artisans.every((a) => a.averageRating >= 4.8),
      'Filter by minimum rating (4.8+)'
    );

    // 13. Keyword Search
    const searchRes = await request('/api/artisans?search=Habimana');
    assert(
      searchRes.status === 200 &&
        searchRes.data.data.artisans.some((a) => a.user?.fullName?.includes('Habimana')),
      'Keyword search matches artisan by name'
    );

    // 14. Pagination
    const pageRes = await request('/api/artisans?page=1&limit=2');
    assert(
      pageRes.status === 200 &&
        pageRes.data.data.artisans.length <= 2 &&
        pageRes.data.data.pagination.page === 1 &&
        pageRes.data.data.pagination.limit === 2,
      'Pagination: returns requested page size and pagination metadata'
    );

    // 15. Invalid Filter Returns 400
    const badDistrictRes = await request('/api/artisans?district=InvalidDistrictName');
    assert(
      badDistrictRes.status === 400 && !badDistrictRes.data.success,
      'Invalid district returns clean HTTP 400 validation error'
    );

    // 16. Detail View: Approved Artisan
    const approvedArtisanId = artisansList[0].id;
    const detailRes = await request(`/api/artisans/${approvedArtisanId}`);
    assert(
      detailRes.status === 200 &&
        detailRes.data.success &&
        detailRes.data.data.nationalIdNumber === undefined &&
        detailRes.data.data.user?.phone === undefined,
      'GET /api/artisans/:id returns public detail without National ID or Phone'
    );

    // 17. Detail View: Unapproved Artisan Returns 404
    const pendingArtisan = await prisma.artisanProfile.findFirst({
      where: { verificationStatus: 'PENDING' },
    });
    if (pendingArtisan) {
      const pendingDetailRes = await request(`/api/artisans/${pendingArtisan.id}`);
      assert(
        pendingDetailRes.status === 404,
        'GET /api/artisans/:id on PENDING artisan returns 404 Not Found'
      );
    }

    // 18. Artisan Self-Management: Update Own Profile
    const updateBioRes = await request('/api/artisans/me', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${artisanToken}` },
      body: {
        bio: 'Updated master electrician bio with solar certifications.',
        startingPrice: 16000,
      },
    });
    assert(
      updateBioRes.status === 200 &&
        updateBioRes.data.data.startingPrice === 16000 &&
        updateBioRes.data.data.maskedNationalId !== undefined,
      'Artisan can update own profile, response includes masked National ID'
    );

    // 19. Client Cannot Access Artisan Self-Management
    const clientPatchRes = await request('/api/artisans/me', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${clientToken}` },
      body: { startingPrice: 20000 },
    });
    assert(
      clientPatchRes.status === 403,
      'Client cannot access PATCH /api/artisans/me (HTTP 403 Forbidden)'
    );

    // 20. Portfolio Upload with Multipart Form
    const formData = new FormData();
    const fakeImageBuffer = Buffer.from('FAKE_IMAGE_DATA_FOR_TESTING');
    const fakeImageBlob = new Blob([fakeImageBuffer], { type: 'image/png' });
    formData.append('image', fakeImageBlob, 'test_work.png');
    formData.append('title', 'Living Room Wiring');
    formData.append('caption', 'Completed wiring in Kacyiru villa');

    const portUploadRes = await request('/api/artisans/me/portfolio', {
      method: 'POST',
      headers: { Authorization: `Bearer ${artisanToken}` },
      body: formData,
    });
    assert(
      portUploadRes.status === 201 && portUploadRes.data.data.imageUrl.includes('/uploads/portfolios/'),
      'Artisan can upload portfolio image (HTTP 201)'
    );
    const uploadedImageId = portUploadRes.data.data.id;

    // 21. Client Cannot Upload Portfolio
    const clientUploadForm = new FormData();
    clientUploadForm.append('image', fakeImageBlob, 'hack.png');
    const clientUploadRes = await request('/api/artisans/me/portfolio', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clientToken}` },
      body: clientUploadForm,
    });
    assert(
      clientUploadRes.status === 403,
      'Client cannot upload portfolio (HTTP 403 Forbidden)'
    );

    // 22. Bad File Type Rejected
    const badFileForm = new FormData();
    const textBlob = new Blob(['console.log("bad file")'], { type: 'text/plain' });
    badFileForm.append('image', textBlob, 'script.txt');
    const badFileRes = await request('/api/artisans/me/portfolio', {
      method: 'POST',
      headers: { Authorization: `Bearer ${artisanToken}` },
      body: badFileForm,
    });
    assert(
      badFileRes.status === 400 && badFileRes.data.message.includes('Invalid file type'),
      'Invalid file type (.txt) is rejected with HTTP 400'
    );

    // 23. Oversized File (> 5MB) Rejected
    const largeForm = new FormData();
    const largeBlob = new Blob([new Uint8Array(5.5 * 1024 * 1024)], { type: 'image/png' });
    largeForm.append('image', largeBlob, 'huge.png');
    const largeFileRes = await request('/api/artisans/me/portfolio', {
      method: 'POST',
      headers: { Authorization: `Bearer ${artisanToken}` },
      body: largeForm,
    });
    assert(
      largeFileRes.status === 400 && largeFileRes.data.message.includes('5MB'),
      'Oversized file (> 5MB) is rejected with HTTP 400'
    );

    // 24. Delete Portfolio Image: Forbidden for Other Artisan
    const artisan2DeleteRes = await request(`/api/artisans/me/portfolio/${uploadedImageId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${artisan2Token}` },
    });
    assert(
      artisan2DeleteRes.status === 403,
      'Another artisan cannot delete someone else portfolio image (HTTP 403 Forbidden)'
    );

    // 25. Delete Portfolio Image: Owner Success
    const ownerDeleteRes = await request(`/api/artisans/me/portfolio/${uploadedImageId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${artisanToken}` },
    });
    assert(
      ownerDeleteRes.status === 200 && ownerDeleteRes.data.success,
      'Owner artisan can delete their own portfolio image'
    );

    // 26. Certificate Upload
    const certForm = new FormData();
    const pdfBlob = new Blob(['%PDF-1.4 FAKE PDF CONTENT'], { type: 'application/pdf' });
    certForm.append('file', pdfBlob, 'wda_level4_cert.pdf');
    certForm.append('title', 'WDA TVET Level 4 Certificate');
    certForm.append('issuingOrg', 'Rwanda TVET Board');
    certForm.append('issueYear', '2020');

    const certRes = await request('/api/artisans/me/certificates', {
      method: 'POST',
      headers: { Authorization: `Bearer ${artisanToken}` },
      body: certForm,
    });
    assert(
      certRes.status === 201 &&
        certRes.data.data.verificationStatus === 'PENDING' &&
        certRes.data.data.fileUrl.includes('/uploads/certificates/'),
      'Artisan can upload certificate document; status defaults to PENDING'
    );

    console.log('\n====================================================');
    console.log(` SUMMARY: ${passed}/${total} PHASE 3 TESTS PASSED`);
    console.log('====================================================\n');
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

runPhase3Tests().catch(async (err) => {
  console.error('Fatal error in Phase 3 test suite:', err);
  if (server) server.close();
  await prisma.$disconnect();
  process.exit(1);
});
