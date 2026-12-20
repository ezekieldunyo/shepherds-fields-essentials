This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Product photos

Products without a photo show a drawing for their category. To use real photos:

1. Make a folder named after the product's slug (the last part of its page address, `/p/<slug>`) and put the photos in it. They show in file-name order, and the first is the main photo:

   ```
   product-photos/
     mini-crossbody-bag/
       1.jpg
       2.jpg
   ```

2. Run `npm run photos:sync`. It uploads the photos to Cloudinary and links them to the product.

The shop shows the new photos within about a minute (reload twice if needed). Running it again replaces a product's photos with what's in its folder; products without a folder aren't touched. JPG, PNG, WebP and HEIC work. The `product-photos` folder is not committed to git.

Set `NEXT_PUBLIC_SITE_URL` before deploying: WhatsApp links, the sitemap and share previews use it.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
