/* RNPL SITE SETTINGS
   Easiest way to edit: Admin dashboard → Site settings, then Publish (download this file and
   upload it to GitHub, assets/js folder). Leave the announcement empty to hide it.
   delivery: charges by PIN-code zone (first 500 g = base, each further 500 g = extra), in rupees.
   gst: set registered to true and the right rate once RNPL has a GSTIN (confirm the rate with your CA). */
window.RNPL_SETTINGS = {
  "person": "Manoj Sharma",
  "phone": "+91 94253 92766",
  "whatsapp": "919425392766",
  "email": "companyrnpl@gmail.com",
  "address": [
    "G-69, Varun Nagar, Rajharsh Colony",
    "Kolar Road, Bhopal, Madhya Pradesh 462042"
  ],
  "announcement": {
    "en": "",
    "hi": ""
  },
  "hero": {
    "title": {
      "en": "Bringing Nature Closer to Everyday Living",
      "hi": "प्रकृति को रोज़मर्रा के जीवन के करीब लाना"
    },
    "text": {
      "en": "At Rudravardhan Naturals Private Limited, we aim to make natural and quality-focused products accessible to consumers through a commitment to responsible business practices, product transparency and customer satisfaction.",
      "hi": "ज़िम्मेदार व्यापार, पारदर्शिता और ग्राहक संतुष्टि के साथ हम प्राकृतिक और गुणवत्ता-केंद्रित उत्पाद लोगों तक पहुँचाना चाहते हैं।"
    }
  },
  "delivery": {
    "from": "Bhopal (462042)",
    "slab": 500,
    "packing": 50,
    "freeAbove": 0,
    "codFee": 0,
    "zones": [
      {
        "id": "local",
        "en": "Within Bhopal",
        "hi": "भोपाल के अंदर",
        "prefixes": [
          "462"
        ],
        "base": 40,
        "extra": 20,
        "days": "1–2"
      },
      {
        "id": "state",
        "en": "Within Madhya Pradesh",
        "hi": "मध्य प्रदेश के अंदर",
        "prefixes": [
          "45",
          "46",
          "47",
          "48"
        ],
        "base": 70,
        "extra": 30,
        "days": "2–4"
      },
      {
        "id": "metro",
        "en": "Metro city",
        "hi": "मेट्रो शहर",
        "prefixes": [
          "110",
          "400",
          "700",
          "600",
          "560",
          "500",
          "411",
          "380"
        ],
        "base": 80,
        "extra": 35,
        "days": "3–5"
      },
      {
        "id": "remote",
        "en": "Remote area (North-East, J&K, Ladakh, islands)",
        "hi": "दूरस्थ क्षेत्र (पूर्वोत्तर, जम्मू-कश्मीर, लद्दाख, द्वीप)",
        "prefixes": [
          "78",
          "79",
          "18",
          "19",
          "744",
          "682555"
        ],
        "base": 120,
        "extra": 60,
        "days": "6–10"
      },
      {
        "id": "rest",
        "en": "Rest of India",
        "hi": "शेष भारत",
        "prefixes": [],
        "base": 85,
        "extra": 40,
        "days": "4–7"
      }
    ]
  },
  "gst": {
    "registered": false,
    "rate": 5
  },
  "coupons": []
};
