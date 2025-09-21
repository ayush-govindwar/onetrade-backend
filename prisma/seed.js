const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log(' Starting database seeding...');

  // Example seed data - modify based on your schema
  const users = [
    {
      email: 'admin@onetrade.com',
      name: 'Admin User'
    },
    {
      email: 'user@onetrade.com',
      name: 'Regular User'
    }
  ];

  // Create users
  for (const userData of users) {
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: userData,
      create: userData
    });
    console.log(` Created/Updated user: ${user.email}`);
  }

  console.log(' Database seeding completed!');
}

main()
  .catch((e) => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
