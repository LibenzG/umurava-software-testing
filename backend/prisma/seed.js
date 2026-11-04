import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log(' Starting database seed for Umurava (Software Modeling Course Project - Kigali, Rwanda)...');

  // Clean existing records in correct order to respect foreign key constraints
  console.log(' Clearing old data...');
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.review.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.availabilitySlot.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.portfolioImage.deleteMany();
  await prisma.artisanProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.category.deleteMany();

  // 1. Seed Categories
  console.log(' Seeding 7 Rwandan Artisan Categories...');
  const categoriesData = [
    {
      name: 'Electrical Installation & Repair',
      slug: 'electrical',
      description: 'Certified domestic and commercial wiring, breaker box installations, lighting, and solar inverter setup.',
      icon: 'Zap',
      isActive: true,
    },
    {
      name: 'Plumbing & Pipe Fitting',
      slug: 'plumbing',
      description: 'Water leak repairs, drainage unclogging, water heater installation, booster pumps, and sanitary fitting.',
      icon: 'Wrench',
      isActive: true,
    },
    {
      name: 'Carpentry & Furniture',
      slug: 'carpentry',
      description: 'Custom wooden furniture, kitchen cabinets, door installations, roof trusses, and wood restorations.',
      icon: 'Hammer',
      isActive: true,
    },
    {
      name: 'Masonry & Tiling',
      slug: 'masonry',
      description: 'Bricklaying, compound paving, foundation work, modern ceramic tile installation, and plastering.',
      icon: 'Layers',
      isActive: true,
    },
    {
      name: 'Tailoring & Fashion Design',
      slug: 'tailoring',
      description: 'Custom bespoke clothing, Umushanana traditional wear, wedding alterations, and uniform sewing.',
      icon: 'Scissors',
      isActive: true,
    },
    {
      name: 'House Painting & Wall Finishing',
      slug: 'painting',
      description: 'Interior and exterior emulsion painting, waterproofing, textured walls, and decorative coatings.',
      icon: 'Paintbrush',
      isActive: true,
    },
    {
      name: 'Welding & Metal Fabrication',
      slug: 'welding',
      description: 'Security gates, window grilles, structural steel roofing frames, and custom steel railings.',
      icon: 'Flame',
      isActive: true,
    },
  ];

  const categories = {};
  for (const cat of categoriesData) {
    const created = await prisma.category.create({ data: cat });
    categories[cat.slug] = created;
  }

  // Password hash for all sample accounts (Password123!)
  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 2. Seed Admin User (Black African Professional System Administrator)
  console.log(' Seeding Admin account...');
  const admin = await prisma.user.create({
    data: {
      email: 'admin@umurava.rw',
      passwordHash,
      fullName: 'System Administrator',
      phone: '+250788123456',
      role: 'ADMIN',
      avatarUrl: '/images/avatars/admin.jpg',
    },
  });

  // 3. Seed 5 Artisan Profiles (All authentic Black African artisans matching trades & genders)
  console.log(' Seeding 5 Artisans with realistic Kigali profiles...');

  // Artisan 1: Male Electrician (Approved)
  const artisanUser1 = await prisma.user.create({
    data: {
      email: 'jeanluc.habimana@umurava.rw',
      passwordHash,
      fullName: 'Jean-Luc Habimana',
      phone: '+250788200101',
      role: 'ARTISAN',
      avatarUrl: '/images/avatars/jean_luc_habimana.jpg',
      artisanProfile: {
        create: {
          categoryId: categories.electrical.id,
          bio: 'Certified master electrician with 6 years experience in high-standard residential wiring, solar inverter installations, and fault diagnosis across Gasabo district.',
          yearsOfExperience: 6,
          district: 'Gasabo',
          sector: 'Kimironko',
          address: 'KG 14 Ave, Near Kimironko Market',
          priceType: 'HOURLY',
          startingPrice: 15000, // 15,000 RWF per hour
          nationalIdNumber: '1199380023456789',
          verificationStatus: 'APPROVED',
          verificationNotes: 'Vetted with RTB TVET Level 4 Certificate.',
          averageRating: 4.9,
          totalReviews: 12,
          portfolioImages: {
            create: [
              {
                imageUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80',
                title: 'Solar Inverter & Battery Bank Setup',
                caption: 'Completed 5kVA solar backup system in Gishushu villa.',
              },
              {
                imageUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80',
                title: 'Modern Breaker Panel Installation',
                caption: 'Neat cable dressing and surge protection in Kimironko.',
              },
            ],
          },
          certificates: {
            create: [
              {
                title: 'RTB TVET Level 4 Electrical Technology',
                fileUrl: '/uploads/certificates/cert_habimana_electrical.pdf',
                issuingOrg: 'Rwanda TVET Board (RTB)',
                issueYear: 2018,
                verificationStatus: 'APPROVED',
              },
            ],
          },
          availabilitySlots: {
            create: [
              { dayOfWeek: 1, startTime: '08:00', endTime: '17:00', isAvailable: true },
              { dayOfWeek: 2, startTime: '08:00', endTime: '17:00', isAvailable: true },
              { dayOfWeek: 3, startTime: '08:00', endTime: '17:00', isAvailable: true },
              { dayOfWeek: 4, startTime: '08:00', endTime: '17:00', isAvailable: true },
              { dayOfWeek: 5, startTime: '08:00', endTime: '17:00', isAvailable: true },
              { dayOfWeek: 6, startTime: '09:00', endTime: '14:00', isAvailable: true },
            ],
          },
        },
      },
    },
  });

  // Artisan 2: Female Tailor & Fashion Designer (Approved)
  const artisanUser2 = await prisma.user.create({
    data: {
      email: 'divine.uwase@umurava.rw',
      passwordHash,
      fullName: 'Divine Uwase',
      phone: '+250788200202',
      role: 'ARTISAN',
      avatarUrl: '/images/avatars/divine_uwase.jpg',
      artisanProfile: {
        create: {
          categoryId: categories.tailoring.id,
          bio: 'Contemporary Rwandan fashion designer with 4 years specializing in bespoke wedding Umushanana attire, African wax print outfits, and precision clothing alterations.',
          yearsOfExperience: 4,
          district: 'Nyarugenge',
          sector: 'Nyamirambo',
          address: 'KN 20 St, Biryogo Area',
          priceType: 'FIXED',
          startingPrice: 25000, // 25,000 RWF per garment/session
          nationalIdNumber: '1199770034567890',
          verificationStatus: 'APPROVED',
          verificationNotes: 'Portfolio verified; high customer satisfaction history.',
          averageRating: 5.0,
          totalReviews: 8,
          portfolioImages: {
            create: [
              {
                imageUrl: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=800&q=80',
                title: 'Traditional Umushanana Wedding Set',
                caption: 'Handcrafted silk and beadwork for traditional Rwandan wedding ceremonies.',
              },
              {
                imageUrl: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=800&q=80',
                title: 'Bespoke African Wax Print Attire',
                caption: 'Contemporary tailored blazer and dress created in Nyamirambo atelier.',
              },
            ],
          },
          availabilitySlots: {
            create: [
              { dayOfWeek: 1, startTime: '09:00', endTime: '18:00', isAvailable: true },
              { dayOfWeek: 2, startTime: '09:00', endTime: '18:00', isAvailable: true },
              { dayOfWeek: 3, startTime: '09:00', endTime: '18:00', isAvailable: true },
              { dayOfWeek: 4, startTime: '09:00', endTime: '18:00', isAvailable: true },
              { dayOfWeek: 5, startTime: '09:00', endTime: '18:00', isAvailable: true },
            ],
          },
        },
      },
    },
  });

  // Artisan 3: Male Master Plumber (Approved)
  const artisanUser3 = await prisma.user.create({
    data: {
      email: 'patrick.mugisha@umurava.rw',
      passwordHash,
      fullName: 'Patrick Mugisha',
      phone: '+250788200303',
      role: 'ARTISAN',
      avatarUrl: '/images/avatars/patrick_mugisha.jpg',
      artisanProfile: {
        create: {
          categoryId: categories.plumbing.id,
          bio: 'Skilled hydraulic plumber with 8 years solving complex water pressure issues, water reservoir tanks, sanitary installations, and emergency pipe bursts in Kicukiro & Gasabo.',
          yearsOfExperience: 8,
          district: 'Kicukiro',
          sector: 'Remera',
          address: 'KK 15 Rd, Near Amahoro Stadium',
          priceType: 'HOURLY',
          startingPrice: 12000, // 12,000 RWF per hour
          nationalIdNumber: '1199180045678901',
          verificationStatus: 'APPROVED',
          verificationNotes: 'Certified plumber with IPRC Kigali credentials.',
          averageRating: 4.8,
          totalReviews: 15,
          portfolioImages: {
            create: [
              {
                imageUrl: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80',
                title: 'High-Pressure Booster Pump Installation',
                caption: 'Residential pump setup with automatic pressure switches in Remera.',
              },
            ],
          },
          availabilitySlots: {
            create: [
              { dayOfWeek: 1, startTime: '07:30', endTime: '18:00', isAvailable: true },
              { dayOfWeek: 2, startTime: '07:30', endTime: '18:00', isAvailable: true },
              { dayOfWeek: 3, startTime: '07:30', endTime: '18:00', isAvailable: true },
              { dayOfWeek: 4, startTime: '07:30', endTime: '18:00', isAvailable: true },
              { dayOfWeek: 5, startTime: '07:30', endTime: '18:00', isAvailable: true },
              { dayOfWeek: 6, startTime: '08:00', endTime: '16:00', isAvailable: true },
            ],
          },
        },
      },
    },
  });

  // Artisan 4: Female House Painter (Approved)
  const artisanUser4 = await prisma.user.create({
    data: {
      email: 'sandrine.mutoni@umurava.rw',
      passwordHash,
      fullName: 'Sandrine Mutoni',
      phone: '+250788200404',
      role: 'ARTISAN',
      avatarUrl: '/images/avatars/sandrine_mutoni.jpg',
      artisanProfile: {
        create: {
          categoryId: categories.painting.id,
          bio: 'Detailed decorative painter with 5 years experience in exterior weatherproof coating, modern interior color schemes, textured finishes, and wood stain lacquering in Kigali villas.',
          yearsOfExperience: 5,
          district: 'Gasabo',
          sector: 'Kacyiru',
          address: 'KG 7 Ave, Near Minispoc',
          priceType: 'HOURLY',
          startingPrice: 10000, // 10,000 RWF per hour
          nationalIdNumber: '1199570056789012',
          verificationStatus: 'APPROVED',
          verificationNotes: 'Approved after on-site review of previous residential contracts.',
          averageRating: 4.7,
          totalReviews: 6,
          portfolioImages: {
            create: [
              {
                imageUrl: '/images/portfolio/painting_wall.jpg',
                title: 'Textured Feature Wall Finish',
                caption: 'Two-tone slate & sage green finish in modern living room, Kacyiru.',
              },
              {
                imageUrl: '/images/portfolio/painting_roller.jpg',
                title: 'Precision Roll & Edge Coating',
                caption: 'Smooth weatherproof emulsion coating with crisp edge masking.',
              },
            ],
          },
          availabilitySlots: {
            create: [
              { dayOfWeek: 1, startTime: '08:00', endTime: '17:00', isAvailable: true },
              { dayOfWeek: 2, startTime: '08:00', endTime: '17:00', isAvailable: true },
              { dayOfWeek: 3, startTime: '08:00', endTime: '17:00', isAvailable: true },
              { dayOfWeek: 4, startTime: '08:00', endTime: '17:00', isAvailable: true },
              { dayOfWeek: 5, startTime: '08:00', endTime: '17:00', isAvailable: true },
            ],
          },
        },
      },
    },
  });

  // Artisan 5: Male Welder & Metal Fabricator (Pending - perfect for admin approval flow)
  const artisanUser5 = await prisma.user.create({
    data: {
      email: 'eric.nshimyumuremyi@umurava.rw',
      passwordHash,
      fullName: 'Eric Nshimyumuremyi',
      phone: '+250788200505',
      role: 'ARTISAN',
      avatarUrl: '/images/avatars/eric_nshimyumuremyi.jpg',
      artisanProfile: {
        create: {
          categoryId: categories.welding.id,
          bio: 'Specialized welder crafting high-security automated gates, ornamental window grilles, and structural steel trusses for residential and commercial compounds.',
          yearsOfExperience: 7,
          district: 'Kicukiro',
          sector: 'Kagarama',
          address: 'KK 31 Ave, Kagarama Center',
          priceType: 'FIXED',
          startingPrice: 30000, // 30,000 RWF per project baseline
          nationalIdNumber: '1199280067890123',
          verificationStatus: 'PENDING', // PENDING for admin demonstration
          verificationNotes: 'National ID and RTB Certificate submitted, awaiting admin audit.',
          averageRating: 0.0,
          totalReviews: 0,
          portfolioImages: {
            create: [
              {
                imageUrl: '/images/portfolio/welding_gate.jpg',
                title: 'Laser Cut Steel Security Gate',
                caption: 'Heavy-duty galvanized gate installed in Niboye compound.',
              },
            ],
          },
          certificates: {
            create: [
              {
                title: 'Welding & Fabrication Certificate Level 3',
                fileUrl: '/uploads/certificates/cert_nshimyumuremyi_welding.pdf',
                issuingOrg: 'Integrated Polytechnic Regional College (IPRC)',
                issueYear: 2019,
                verificationStatus: 'PENDING',
              },
            ],
          },
          availabilitySlots: {
            create: [
              { dayOfWeek: 1, startTime: '08:00', endTime: '17:30', isAvailable: true },
              { dayOfWeek: 2, startTime: '08:00', endTime: '17:30', isAvailable: true },
              { dayOfWeek: 3, startTime: '08:00', endTime: '17:30', isAvailable: true },
              { dayOfWeek: 4, startTime: '08:00', endTime: '17:30', isAvailable: true },
              { dayOfWeek: 5, startTime: '08:00', endTime: '17:30', isAvailable: true },
              { dayOfWeek: 6, startTime: '08:30', endTime: '14:00', isAvailable: true },
            ],
          },
        },
      },
    },
  });

  // 4. Seed 3 Client Users (Black African Clients in Kigali)
  console.log(' Seeding 3 Client users in Kigali...');
  const client1 = await prisma.user.create({
    data: {
      email: 'aline.mutesi@gmail.com',
      passwordHash,
      fullName: 'Aline Mutesi',
      phone: '+250788300101',
      role: 'CLIENT',
      avatarUrl: '/images/avatars/aline_mutesi.jpg',
    },
  });

  const client2 = await prisma.user.create({
    data: {
      email: 'christian.kwizera@gmail.com',
      passwordHash,
      fullName: 'Christian Kwizera',
      phone: '+250788300202',
      role: 'CLIENT',
      avatarUrl: '/images/avatars/christian_kwizera.jpg',
    },
  });

  const client3 = await prisma.user.create({
    data: {
      email: 'grace.ingabire@gmail.com',
      passwordHash,
      fullName: 'Grace Ingabire',
      phone: '+250788300303',
      role: 'CLIENT',
      avatarUrl: '/images/avatars/grace_ingabire.jpg',
    },
  });

  console.log(' Database seed completed successfully!');
  console.log('----------------------------------------------------');
  console.log(' Credentials Summary:');
  console.log(' Admin:   admin@umurava.rw          | Password123!');
  console.log(' Artisan: jeanluc.habimana@umurava.rw | Password123! (Electrician - Male, Approved)');
  console.log(' Artisan: divine.uwase@umurava.rw    | Password123! (Tailor - Female, Approved)');
  console.log(' Artisan: patrick.mugisha@umurava.rw | Password123! (Plumber - Male, Approved)');
  console.log(' Artisan: sandrine.mutoni@umurava.rw | Password123! (Painter - Female, Approved)');
  console.log(' Artisan: eric.nshimyumuremyi@umurava.rw | Password123! (Welder - Male, Pending)');
  console.log(' Client:  aline.mutesi@gmail.com     | Password123! (Female)');
  console.log(' Client:  christian.kwizera@gmail.com | Password123! (Male)');
  console.log(' Client:  grace.ingabire@gmail.com    | Password123! (Female)');
  console.log('----------------------------------------------------');
}

main()
  .catch((e) => {
    console.error(' Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
