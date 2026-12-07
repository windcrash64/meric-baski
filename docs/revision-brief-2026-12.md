# Site revision brief, December 2026

## Who reads this site

Owners of print shops, sign makers, textile and promo workshops in Turkey. Most are traditional and practical. Many have run the same business for twenty years and buy one machine every few years. They read on a phone, often in the workshop, and decide by talking to someone they trust. They don't want a tech-startup site. They want straight answers.

## The one idea

**Showroom, not brochure.** Every page answers the three questions an owner asks when he walks into a showroom:

1. **Ne basar?** What will it print, on what?
2. **Atölyeme sığar mı?** How big is it, how heavy, what power does it need?
3. **Kim kurar, bozulunca ne olur?** Who sets it up, and what happens when it breaks?

The signature element is the **scale drawing**: every machine with dimensions in its brochure gets a plain technical front and top view, drawn from the catalogue figures, next to a 1.75 m person and a standard 90 × 210 cm door. It answers "will it fit?" in one glance. It is quiet, technical, and true, because every line comes from the brochure numbers. It fits the trade better than a flashy 3D viewer, and the research backs it: buyers ask about footprint first, and big-brand pages rarely use 3D.

## What changes

- **Entry by output, not jargon.** The home page asks "Ne basmak istiyorsunuz?" and lets people pick t-shirts, mugs, signs, packaging, glass or vehicles. A short three-step chooser (what you print → roll or rigid → width) narrows 72 models to a few. Precedent: HP Latex's "What are you looking to print?", Roland's product finder.
- **Site search.** Model codes, materials, faults. A static index (Pagefind), so search works without a server.
- **Navigation.** "Makineler" opens a panel with two clear columns: by what you print, and by machine type, both with pictures.
- **Sections that look different from each other.** The numbered mono label hanging on the left ("01 — UYGULAMALAR") is gone. Each section gets a plain heading and a "see all" link on one line, then content shaped for what it holds: a picture grid, a drawing, a short list, a band.
- **Product pages people can scan.** A key-number strip at the top (print width, heads, ink, size). Sections in a fixed order on every machine: what it prints, size and placement, technical data (grouped), consumables, similar models. A sticky "Teklif iste / WhatsApp" bar on phones.
- **Pictures.** Product photos stay the real machines. Where we redo them (gpt-image-2 via Codex, on the user's ChatGPT plan), the input is the brochure photo, and each result is checked side by side against the original before it ships. A redone photo that changes the machine is rejected. Pictures of printed output are illustrative and labelled as such in the footer credit.

## Voice

Business owner talking to business owner. Say what we do, not what we promise.

- Yes: "Kurulumu ve ilk eğitimi biz yapıyoruz." "Çoğu arızaya önce telefonla ve uzaktan bakıyoruz; gerekirse yerine geliyoruz." "Sık değişen parçaları elde tutmaya çalışıyoruz; olmayanın gelme süresini önceden söylüyoruz."
- No: response times in hours, city counts, install counts, warranty months, "garantili", "her zaman", "en iyi", "lider", "profesyonel çözümler".
- Any fact about Maven that Kemal has not confirmed (founding year, installs, cities, warranty terms, stock) is removed until he does. These are listed in `atlas/00-inbox/open-questions-2026-12-07.md`, question 13.

## Out of scope for this pass

The brand site (maven-baski-sistemleri), real contact details (waiting on Kemal), and the 21 photos with no larger source.
