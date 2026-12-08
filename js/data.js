/* ==========================================================================
   VIP GYM DUBAI: site content
   Edit prices, plans, products, coaches and reviews here. The page renders
   everything below automatically; no other file needs to change.
   All prices are in AED and include 5% VAT.
   ========================================================================== */

window.VIP = {
  site: {
    name: 'VIP Gym Dubai',
    founded: 2002,
    whatsapp: '971581056410',          // digits only, used for wa.me links
    phoneDisplay: '+971 58 105 6410',
    phoneHref: 'tel:+971581056410',
    email: 'info@vipgymdubai.com',
    address: 'Al Mina Residence, Al Mina Road (next to Capital Hotel), Dubai, UAE',
    mapsLink: 'https://g.co/kgs/4egB7VC',
    mapEmbed: 'https://maps.google.com/maps?q=VIP%20Gym%20Fitness%20Center%20Al%20Mina%20Road%20Dubai&z=16&output=embed',
    instagram: 'https://www.instagram.com/vipgym.dxb/',
    facebook: 'https://www.facebook.com/VIPGymDubai/',
    googleReviews: 'https://g.co/kgs/4egB7VC',
    reviewCount: 658,
    /* How "Buy now" works on plans:
       'whatsapp'    → opens WhatsApp with the plan pre-filled (works on any host)
       'woocommerce' → sends the visitor to the existing WooCommerce cart using each plan's `wc` id */
    checkout: 'whatsapp',
    wooBase: 'https://vipgymdubai.com'
  },

  planCategories: [
    { id: 'all',       label: 'All plans' },
    { id: 'gym',       label: 'Gym memberships',   blurb: 'Flexible access for a day, a short visit, or a long-term commitment.' },
    { id: 'couple',    label: 'Couple',            blurb: 'Train together on one shared membership.' },
    { id: 'pt',        label: 'Personal training', blurb: 'Coaching packages for strength, conditioning and body transformation.' },
    { id: 'couple-pt', label: 'Couple training',   blurb: 'Personal training packages designed for two.' }
  ],

  /* days / months / sessions drive the "per day / per month / per session" value line.
     `was` shows a struck-through regular price. `tag` adds a promo label. */
  plans: [
    // Gym memberships and passes
    { id: 'day-pass',  wc: 9487, cat: 'gym', name: 'Day Pass',            duration: '1 day',    days: 1,    price: 49,   features: ['Unlimited visits', 'All branches'] },
    { id: '10-days',   wc: 9488, cat: 'gym', name: '10 Days Membership',  duration: '10 days',  days: 10,   price: 149,  features: ['Unlimited visits', 'All branches'] },
    { id: 'silver',    wc: 9460, cat: 'gym', name: 'Silver',              duration: '1 month',  months: 1,  price: 329,  features: ['Unlimited visits', 'Classes', 'All branches'] },
    { id: 'winter',    wc: 9489, cat: 'gym', name: 'Winter Offer',        duration: '90 days',  months: 3,  price: 666,  was: 799, tag: 'Winter offer', features: ['Unlimited visits', '30-day freeze', 'All branches'] },
    { id: 'gold',      wc: 9461, cat: 'gym', name: 'Gold',                duration: '3 months', months: 3,  price: 799,  features: ['Unlimited visits', 'Classes', '1 PT session', '2 guest passes', '30-day freeze', 'All branches'] },
    { id: '3-plus-1',  wc: 9490, cat: 'gym', name: 'Buy 3 Months, Get 1 Month Free', duration: '120 days', months: 4, price: 799, tag: '1 month free', features: ['Unlimited visits', '30-day freeze', 'All branches'] },
    { id: 'platinum',  wc: 9462, cat: 'gym', name: 'Platinum',            duration: '6 months', months: 6,  price: 1299, features: ['Unlimited visits', 'Classes', '2 PT sessions', '3 guest passes', '30-day freeze', 'All branches'] },
    { id: 'diamond',   wc: 9463, cat: 'gym', name: 'Diamond',             duration: '12 months', months: 12, price: 2199, features: ['Unlimited visits', 'Classes', '3 PT sessions', '4 guest passes', '30-day freeze', 'All branches'] },

    // Couple memberships
    { id: 'couple-3',  wc: 9491, cat: 'couple', name: '3 Month Couple',  duration: '3 months',  months: 3,  price: 1199, features: ['Membership for 2', 'Unlimited visits', '30-day freeze', 'All branches'] },
    { id: 'couple-6',  wc: 9492, cat: 'couple', name: '6 Month Couple',  duration: '6 months',  months: 6,  price: 2199, features: ['Membership for 2', 'Unlimited visits', '30-day freeze', 'All branches'] },
    { id: 'couple-12', wc: 9493, cat: 'couple', name: '12 Month Couple', duration: '12 months', months: 12, price: 3999, features: ['Membership for 2', 'Unlimited visits', '30-day freeze', 'All branches'] },

    // Personal training packages
    { id: 'pt-5',   wc: 9494, cat: 'pt', name: '5 Sessions',   duration: '10 days',  sessions: 5,  price: 880,  features: ['5 personal training sessions', '2 guest passes', 'All branches'] },
    { id: 'pt-10',  wc: 9495, cat: 'pt', name: '10 Sessions',  duration: '20 days',  sessions: 10, price: 1699, features: ['10 personal training sessions', 'All branches'] },
    { id: 'pt-14',  wc: 9496, cat: 'pt', name: '14 Sessions',  duration: '1 month',  sessions: 14, price: 1899, tag: 'Hot deal', features: ['14 personal training sessions', 'All branches'] },
    { id: 'pt-20',  wc: 9497, cat: 'pt', name: '20 Sessions',  duration: '40 days',  sessions: 20, price: 2799, features: ['20 personal training sessions', 'All branches'] },
    { id: 'pt-30',  wc: 9498, cat: 'pt', name: '30 Sessions',  duration: '60 days',  sessions: 30, price: 3899, features: ['30 personal training sessions', 'All branches'] },
    { id: 'pt-50',  wc: 9499, cat: 'pt', name: '50 Sessions',  duration: '3 months', sessions: 50, price: 5999, features: ['50 personal training sessions', '30-day freeze', 'All branches'] },

    // Couple personal training
    { id: 'cpt-10', wc: 9500, cat: 'couple-pt', name: '10 Sessions Couple', duration: '1 month', sessions: 10, price: 2700, features: ['10 couple training sessions', 'All branches'] },
    { id: 'cpt-20', wc: 9501, cat: 'couple-pt', name: '20 Sessions Couple', duration: '45 days', sessions: 20, price: 4800, features: ['20 couple training sessions', 'All branches'] },
    { id: 'cpt-30', wc: 9502, cat: 'couple-pt', name: '30 Sessions Couple', duration: '60 days', sessions: 30, price: 7000, features: ['30 couple training sessions', 'All branches'] }
  ],

  productCategories: [
    { id: 'all',         label: 'All products' },
    { id: 'supplements', label: 'Supplements' },
    { id: 'apparel',     label: 'Apparel' },
    { id: 'accessories', label: 'Accessories' }
  ],

  /* SAMPLE PRODUCTS: the current website has no shop.
     Replace names, prices and options with your real stock before going live.
     `art` picks the built-in illustration: tub | shaker | tee | hoodie | straps | towel | belt | bottle
     To use a photo instead, add  image: 'assets/img/your-photo.jpg'  */
  products: [
    { id: 'whey',     cat: 'supplements', name: 'Whey Protein Isolate', size: '2 kg',        price: 289, art: 'tub',    tone: '#e3192f', desc: '25 g protein per scoop for recovery after training.', options: { label: 'Flavour', values: ['Double chocolate', 'Vanilla', 'Cookies and cream'] } },
    { id: 'creatine', cat: 'supplements', name: 'Creatine Monohydrate', size: '300 g',       price: 119, art: 'tub',    tone: '#f3f3ef', desc: 'Unflavoured micronised creatine, 5 g daily serving.' },
    { id: 'pre',      cat: 'supplements', name: 'Pre-Workout',          size: '30 servings', price: 149, art: 'tub',    tone: '#ffb547', desc: 'Caffeine and beta-alanine for heavy sessions.', options: { label: 'Flavour', values: ['Fruit punch', 'Blue raspberry'] } },
    { id: 'bcaa',     cat: 'supplements', name: 'BCAA Recovery',        size: '30 servings', price: 129, art: 'tub',    tone: '#8fd0ff', desc: '2:1:1 amino acids to sip during long workouts.', options: { label: 'Flavour', values: ['Watermelon', 'Lemon lime'] } },
    { id: 'tee',      cat: 'apparel',     name: 'VIP Training Tee',     size: 'Dry-fit',     price: 89,  art: 'tee',    tone: '#17181b', desc: 'Lightweight dry-fit shirt with chest logo.', options: { label: 'Size', values: ['S', 'M', 'L', 'XL', 'XXL'] } },
    { id: 'hoodie',   cat: 'apparel',     name: 'VIP Heavy Hoodie',     size: '380 gsm',     price: 179, art: 'hoodie', tone: '#e3192f', desc: 'Brushed fleece hoodie for cold mornings.', options: { label: 'Size', values: ['S', 'M', 'L', 'XL', 'XXL'] } },
    { id: 'shaker',   cat: 'accessories', name: 'VIP Shaker',           size: '700 ml',      price: 35,  art: 'shaker', tone: '#e3192f', desc: 'Leak-proof lid with mixing ball.' },
    { id: 'bottle',   cat: 'accessories', name: 'Steel Water Bottle',   size: '1 litre',     price: 69,  art: 'bottle', tone: '#a4a8b0', desc: 'Double-wall insulated, keeps water cold for 24 hours.' },
    { id: 'straps',   cat: 'accessories', name: 'Lifting Straps',       size: 'Pair',        price: 45,  art: 'straps', tone: '#e3192f', desc: 'Padded cotton straps for heavy pulls.' },
    { id: 'belt',     cat: 'accessories', name: 'Lever Lifting Belt',   size: '10 mm',       price: 249, art: 'belt',   tone: '#17181b', desc: 'Leather powerlifting belt with steel lever buckle.', options: { label: 'Size', values: ['S', 'M', 'L', 'XL'] } },
    { id: 'towel',    cat: 'accessories', name: 'Gym Towel',            size: '40 × 90 cm',  price: 39,  art: 'towel',  tone: '#e3192f', desc: 'Quick-dry microfibre towel with logo.' }
  ],

  coaches: [
    { id: 'sameer',  name: 'Sameer',  role: 'Fitness & Strength Coach',       img: 'assets/img/portrait-sameer.jpg',  poster: 'assets/img/poster-sameer.jpg',
      bio: 'Focused on helping you build lean muscle, maximise physical strength and achieve total body transformations.',
      skills: ['Strength training', 'Cardio and fitness conditioning', 'Fat loss and body transformation', 'Muscle building'] },
    { id: 'shahin',  name: 'Shahin',  role: 'Fitness & Strength Coach',       img: 'assets/img/portrait-shahin.jpg',  poster: 'assets/img/poster-shahin.jpg',
      bio: 'Dedicated to helping you build maximum muscle, transform your physique and achieve peak physical performance through expert guidance.',
      skills: ['Strength training', 'Bodybuilding and muscle building', 'Cardio and fitness conditioning', 'Body transformation'] },
    { id: 'teran',   name: 'Teran',   role: 'Fitness & Bodybuilding Coach',   img: 'assets/img/portrait-teran.jpg',   poster: 'assets/img/poster-teran.jpg',
      bio: 'Dedicated to helping you build lean muscle, transform your physique and maximise your athletic potential through structured training.',
      skills: ['Muscle building and bodybuilding', 'Fat loss and body transformation', 'Strength training', 'Cardio and fitness conditioning'] },
    { id: 'swaroop', name: 'Swaroop', role: 'Fitness & Transformation Coach', img: 'assets/img/portrait-swaroop.jpg', poster: 'assets/img/poster-swaroop.jpg',
      bio: 'Dedicated to helping you achieve your physical goals through structured training, metabolic conditioning and high-energy motivation.',
      skills: ['Fat loss and body transformation', 'Strength training', 'Cardio and fitness conditioning', 'Group sessions and aerobics'] },
    { id: 'salah',   name: 'Salah',   role: 'Fitness & Bodybuilding Coach',   img: 'assets/img/portrait-salah.jpg',   poster: 'assets/img/poster-salah.jpg',
      bio: 'Dedicated to helping you build lean muscle, transform your physique and achieve peak physical conditioning through expert guidance.',
      skills: ['Bodybuilding and muscle building', 'Strength training', 'Body transformation', 'Fitness conditioning'] }
  ],

  /* Verbatim Google reviews shown on the current site */
  reviews: [
    { name: 'Aashish D', stars: 5, text: 'A great place if you want to come in, do your work outs and leave in peace. Good amount of parking around, equipment is good and the staff are kind. Irfan and Aliyah were the ones who I talked with. I had come in only wanting to use the gym for about a month and they were very nice in accomodating me. Would definitely recommend this place!' },
    { name: 'Mustafa Ahmed Siddiqui', stars: 5, text: 'Awesome equipments, gym feels like a gym and not a influencers hangout place. Crowd managed very well' },
    { name: 'Mary Wangari', stars: 5, text: 'The best Gym in Dubai I ever been to 😍😎I would highly recommend' },
    { name: 'irene bautista', stars: 4, text: 'Awesome atmosphere.. have excellent staffs..always clean and neat… i highly recommend it if you live nearby🫶' },
    { name: 'Favas Iqbal', stars: 5, text: 'Very good gym with advanced equipments and trainers especially Mr. Irfan' }
  ],

  gallery: [
    { src: 'assets/img/gal-2.jpg', alt: 'Members and guests gathered for an event at VIP Gym' },
    { src: 'assets/img/gal-5.jpg', alt: 'A member training on the cable station' },
    { src: 'assets/img/gal-3.jpg', alt: 'A guest athlete speaking to members at a VIP Gym event' },
    { src: 'assets/img/gal-4.jpg', alt: 'A guest athlete signing a banner at a VIP Gym celebration' },
    { src: 'assets/img/gal-1.jpg', alt: 'Cake-cutting celebration with the nutrition partner at VIP Gym' },
    { src: 'assets/img/gal-6.jpg', alt: 'Two athletes posing in front of the bodybuilding mural' }
  ]
};
