/* RNPL PRODUCT LIST. After editing, run:  python tools/build.py
   Price: put a number (e.g. 120) in place of null to show a price.
   While a price is null the site shows "Price on enquiry".
   Add only products and facts that are approved for sale. */
window.RNPL_PRODUCTS = [
  {
    "id": "elaichi", "cat": "cardamom", "img": "assets/img/pack-elaichi.webp?v=2", "photo": "assets/img/photo-elaichi.jpg",
    "character": { "en": "Sweet, warm aroma", "hi": "मीठी, सौम्य खुशबू" },
    "name": { "en": "Manoj Elaichi (Cardamom)", "hi": "मनोज इलायची" },
    "short": { "en": "The fragrant spice behind a good cup of chai and many Indian sweets.", "hi": "चाय और मिठाइयों में स्वाद और खुशबू लाने वाला मसाला।" },
    "overview": { "en": "Cardamom, known across India as elaichi, is valued for its sweet, warm aroma. A small quantity is enough to flavour tea, desserts, rice dishes and spice blends, which makes it one of the most familiar spices in the Indian kitchen.", "hi": "इलायची अपनी मीठी और सौम्य खुशबू के लिए पसंद की जाती है। थोड़ी सी मात्रा ही चाय, मिठाई, चावल के व्यंजन और मसालों में स्वाद लाने के लिए काफी होती है।" },
    "uses": { "en": "Tea and coffee, kheer, halwa and other sweets, pulao and biryani, and home-made spice blends.", "hi": "चाय और कॉफी, खीर, हलवा और अन्य मिठाइयाँ, पुलाव, बिरयानी और घर के मसाले।" },
    "sizes": [{ "w": "10 g", "price": null }], "otherSizes": true
  },
  {
    "id": "haldi", "cat": "spices", "img": "assets/img/pack-haldi.webp?v=2", "photo": "assets/img/photo-haldi.jpg",
    "character": { "en": "Earthy flavour and golden colour", "hi": "सौंधा स्वाद और सुनहरा रंग" },
    "name": { "en": "Manoj Haldi (Turmeric)", "hi": "मनोज हल्दी" },
    "short": { "en": "An everyday spice that gives Indian food its golden colour.", "hi": "भारतीय खाने को सुनहरा रंग देने वाला रोज़ का मसाला।" },
    "overview": { "en": "Turmeric, or haldi, is a staple of Indian cooking. It brings an earthy flavour and a distinctive golden colour to dals, vegetables and curries, and is used in small amounts in most home kitchens.", "hi": "हल्दी भारतीय रसोई का ज़रूरी मसाला है। यह दाल, सब्ज़ी और करी को सौंधा स्वाद और सुनहरा रंग देती है।" },
    "uses": { "en": "Dals, curries, vegetables, rice, marinades and pickles.", "hi": "दाल, करी, सब्ज़ी, चावल, मैरिनेड और अचार।" },
    "sizes": [{ "w": "", "price": null }], "otherSizes": false
  },
  {
    "id": "mirch", "cat": "spices", "img": "assets/img/pack-mirch.webp?v=2", "photo": "assets/img/photo-mirch.jpg",
    "character": { "en": "Adds heat and red colour to food", "hi": "खाने में तीखापन और लाल रंग" },
    "name": { "en": "Manoj Lal Mirch (Red Chilli)", "hi": "मनोज लाल मिर्च" },
    "short": { "en": "Colour and heat for curries, chutneys and everyday cooking.", "hi": "करी, चटनी और रोज़ के खाने के लिए रंग और तीखापन।" },
    "overview": { "en": "Red chilli, or lal mirch, adds heat and colour to a wide range of Indian dishes. The quantity can be adjusted to taste, from a light pinch in a dal to a generous spoonful in a spicy curry.", "hi": "लाल मिर्च कई भारतीय व्यंजनों में रंग और तीखापन लाती है। स्वाद के अनुसार इसकी मात्रा कम या ज़्यादा की जा सकती है।" },
    "uses": { "en": "Curries, tempering, chutneys, marinades, snacks and pickles.", "hi": "करी, तड़का, चटनी, मैरिनेड, नमकीन और अचार।" },
    "sizes": [{ "w": "", "price": null }], "otherSizes": false
  },
  {
    "id": "dhania", "cat": "spices", "img": "assets/img/pack-dhania.webp?v=2", "photo": "assets/img/photo-dhania.jpg",
    "character": { "en": "Mild, slightly citrusy flavour", "hi": "हल्का, ताज़ा स्वाद" },
    "name": { "en": "Manoj Dhania (Coriander)", "hi": "मनोज धनिया" },
    "short": { "en": "A mild, citrusy spice used as a base in countless Indian dishes.", "hi": "अनगिनत भारतीय व्यंजनों का आधार, हल्की ताज़ा खुशबू वाला मसाला।" },
    "overview": { "en": "Coriander, or dhania, has a mild and slightly citrusy flavour that blends well with other spices. It is commonly used as a base for gravies and dry vegetable dishes.", "hi": "धनिये का स्वाद हल्का और ताज़ा होता है, जो दूसरे मसालों के साथ अच्छा मेल खाता है। यह ग्रेवी और सूखी सब्ज़ियों में आम तौर पर डाला जाता है।" },
    "uses": { "en": "Gravies, vegetables, dals, stuffings and spice blends.", "hi": "ग्रेवी, सब्ज़ी, दाल, भरावन और मसालों के मिश्रण।" },
    "sizes": [{ "w": "", "price": null }], "otherSizes": false
  }
];
