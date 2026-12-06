import "dotenv/config";
import mongoose from "mongoose";
import crypto from "crypto";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";
import Product from "./models/Product.js";
import { Category, Brand, Collection } from "./models/Catalog.js";
import { Coupon, Review, getSettings } from "./models/Misc.js";
import {
  categories,
  brands,
  collections,
  products,
  colorOf,
} from "./data/catalogData.js";
import { slugify } from "./utils/helpers.js";

await connectDB();

const wipe = process.argv.includes("--fresh");

if (wipe) {
  await Promise.all([
    Product.deleteMany(),
    Category.deleteMany(),
    Brand.deleteMany(),
    Collection.deleteMany(),
    Coupon.deleteMany(),
    Review.deleteMany(),
  ]);
}

// ---- Admin account: credentials come from .env
const adminEmail = process.env.ADMIN_EMAIL;
let adminPassword = process.env.ADMIN_PASSWORD;

if (adminEmail) {
  if (!adminPassword || adminPassword.startsWith("choose-")) {
    adminPassword = crypto.randomBytes(9).toString("base64url") + "9a";
    console.log(
      `No ADMIN_PASSWORD set. Generated one for this run: ${adminPassword}`,
    );
  }

  const existing = await User.findOne({
    email: adminEmail.toLowerCase(),
  });

  if (!existing) {
    await User.create({
      name: "Store Admin",
      email: adminEmail,
      password: adminPassword,
      role: "admin",
      emailVerified: true,
    });

    console.log(`Admin created: ${adminEmail}`);
  } else {
    existing.password = adminPassword;
    existing.role = "admin";
    existing.emailVerified = true;
    await existing.save();

    console.log(`Existing admin credentials updated: ${adminEmail}`);
  }
} else {
  console.log("ADMIN_EMAIL not set: skipped admin creation");
}

// ---- Preserve existing catalog unless --fresh is specified
if (!wipe && (await Product.countDocuments())) {
  console.log(
    'Catalog already has products. Use "npm run seed -- --fresh" to rebuild it.',
  );
  await getSettings();
  await mongoose.disconnect();
  process.exit(0);
}

const catDocs = Object.fromEntries(
  (
    await Category.insertMany(
      categories.map(({ shape, ...category }) => category),
    )
  ).map((category) => [category.slug, category]),
);

const brandDocs = Object.fromEntries(
  (await Brand.insertMany(brands)).map((brand) => [brand.slug, brand]),
);

const colDocs = Object.fromEntries(
  (
    await Collection.insertMany(
      collections.map((collection) => ({
        ...collection,
        image: { url: "/editorial/collection.svg" },
      })),
    )
  ).map((collection) => [collection.slug, collection]),
);

// ---- Category images
const catImg = {
  dresses: "women",
  shirts: "men",
  accessories: "accessories",
};

for (const [slug, img] of Object.entries(catImg)) {
  await Category.updateOne(
    { slug },
    { image: { url: `/editorial/${img}.svg` } },
  );
}

// ---- Products
const docs = products.map(
  (
    [
      name,
      cat,
      gender,
      brand,
      price,
      discount,
      colors,
      sizes,
      best,
      featured,
      col,
      description,
      details,
    ],
    i,
  ) => {
    const slug = slugify(name);

    return {
      name,
      slug,
      description,
      details,
      price,
      discountPrice: discount,
      gender,
      category: catDocs[cat]._id,
      brand: brandDocs[brand]._id,
      collectionRef: col ? colDocs[col]._id : undefined,
      images: [1, 2].map((n) => ({
        url: `/products/${slug}-${n}.svg`,
        publicId: `seed:${slug}-${n}`,
      })),
      variants: colors.flatMap((ck) =>
        sizes.map((size, si) => ({
          size,
          color: colorOf(ck)[0],
          colorHex: colorOf(ck)[1],
          stock: (i * 7 + si * 3) % 11 === 0 ? 0 : 4 + ((i + si) % 9),
          sku: `${slug.slice(0, 6).toUpperCase()}-${ck.slice(0, 2).toUpperCase()}-${size}`,
        })),
      ),
      bestSeller: best,
      featured,
      soldCount: best ? 40 + i * 3 : 5 + i,
      createdAt: new Date(Date.now() - i * 86400000 * 2),
    };
  },
);

await Product.insertMany(docs);

// ---- Coupons
await Coupon.insertMany([
  {
    code: "WELCOME10",
    type: "percent",
    value: 10,
    minSubtotal: 3000,
    campaign: "Welcome offer",
  },
  {
    code: "SANA500",
    type: "fixed",
    value: 500,
    minSubtotal: 5000,
    campaign: "Fixed PKR 500 off",
  },
]);

await getSettings();

console.log(
  `Seeded ${docs.length} products, ${categories.length} categories, ${brands.length} brands, ${collections.length} collections, 2 coupons.`,
);

await mongoose.disconnect();
