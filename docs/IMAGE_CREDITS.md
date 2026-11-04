# Umurava Imagery & Attribution Credits

All people photography and artisan trade imagery used across the **Umurava** platform are strictly curated to represent **Black African (Rwandan)** artisans, professionals, and clients in direct alignment with the project's authentic Kigali context.

All image assets are stored locally in `/frontend/public/images/` to guarantee fast, zero-latency rendering and offline availability without 404 broken links or third-party hotlinking failures.

---

## 1. User & Artisan Avatars Audit

Every seeded avatar has been audited to confirm it displays an authentic Black African individual with the correct gender and trade-appropriate appearance:

| Name | Role / Trade | Gender | Local Asset Path | Origin & Visual Representation |
|---|---|---|---|---|
| **System Administrator** | Platform Admin | Male | `/images/avatars/admin.jpg` | Black African IT professional with glasses in a modern workplace setting. |
| **Jean-Luc Habimana** | Electrician (Gasabo) | Male | `/images/avatars/jean_luc_habimana.jpg` | Black African man in glasses and dark beret. High-vibrancy portrait. |
| **Divine Uwase** | Tailor & Fashion (Nyarugenge) | Female | `/images/avatars/divine_uwase.jpg` | Black African woman artisan with natural hair overlooking city skyline. |
| **Patrick Mugisha** | Master Plumber (Kicukiro) | Male | `/images/avatars/patrick_mugisha.jpg` | Confident, sturdy Black African craftsman in dark work shirt. |
| **Sandrine Mutoni** | House Painter (Gasabo) | Female | `/images/avatars/sandrine_mutoni.jpg` | Black Rwandan craftswoman in durable painter overalls with authentic paint flecks in front of a Kigali residential home. |
| **Eric Nshimyumuremyi** | Welder & Fabricator (Kicukiro) | Male | `/images/avatars/eric_nshimyumuremyi.jpg` | Smiling Black African tradesman in vibrant green work shirt. |
| **Aline Mutesi** | Client (Gasabo) | Female | `/images/avatars/aline_mutesi.jpg` | Black Rwandan young professional woman client in Kigali living/working space in warm terracotta blazer. |
| **Christian Kwizera** | Client (Kicukiro) | Male | `/images/avatars/christian_kwizera.jpg` | Black Rwandan young professional client in Kigali apartment in navy polo shirt. |
| **Grace Ingabire** | Client (Nyarugenge) | Female | `/images/avatars/grace_ingabire.jpg` | Black Rwandan woman client smiling warmly at home wearing a colorful Ankara wax-print top. |

---

## 2. Trade Portfolio Imagery

All portfolio photos demonstrate realistic, high-quality artisanal craftsmanship relevant to Kigali construction, interior decoration, and domestic maintenance:

| Trade | Work Title | Content Description | Local Asset Path / Source |
|---|---|---|---|
| **Electrical & Solar** | Solar Inverter & Battery Bank | Completed 5kVA solar backup system in Gishushu villa | `photo-1621905251189-08b45d6a269e` (Unsplash) |
| **Electrical & Solar** | Modern Breaker Panel Installation | Neat cable dressing and surge protection board in Kimironko | `photo-1558494949-ef010cbdcc31` (Unsplash) |
| **Tailoring & Fashion** | Traditional Umushanana Set | Handcrafted traditional silk ceremonial attire with beadwork | `photo-1590736969955-71cc94801759` (Unsplash) |
| **Tailoring & Fashion** | Bespoke African Wax Print Dress | Contemporary tailored blazer and dress created in Nyamirambo atelier | `photo-1558769132-cb1aea458c5e` (Unsplash) |
| **Plumbing & Pipes** | Booster Pump Installation | High-pressure residential pump and PVC piping in Remera | `photo-1585704032915-c3400ca199e7` (Unsplash) |
| **House Painting** | Textured Feature Wall Finish | Modern living room in Kigali with sage green and slate textured accent wall | `/images/portfolio/painting_wall.jpg` |
| **House Painting** | Precision Roll & Edge Coating | Clean emulsion application with professional roller and edge masking | `/images/portfolio/painting_roller.jpg` |
| **Metal Welding** | Galvanized Laser Cut Security Gate | Heavy-duty ornamental laser-cut steel gate for a Kigali compound | `/images/portfolio/welding_gate.jpg` |

---

## 3. Neutral Fallback Policy

In case of any image loading error or when a newly registered user has not yet uploaded a profile photo, the platform never displays generic silhouettes or stock faces. Instead, the **`Avatar.jsx`** component dynamically generates the user's initials over a dignified Rwandan jewel-tone circular background (Emerald `#0F5132`, Amber `#D97706`, Slate `#1E293B`, Deep Blue `#1D4ED8`, Plum `#581C87`).
