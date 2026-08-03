// scripts/seedContent.js
// ---------------------------------------------------------------
// Pre-fills the database with Dr. G.V. Gopi's real, publicly-published
// profile information — sourced from his official WII faculty page
// (wii.gov.in/gopigv) and his official Curriculum Vitae published on
// the WII website (v1.wii.gov.in), so the site starts with genuine,
// substantial content rather than being empty.
//
// This is entirely optional and safe to skip — everything it adds
// can be edited, reordered, or deleted afterwards from the admin
// dashboard. Photos/videos are NOT seeded (no stock images are
// used); Dr. Gopi can upload his own from the admin panel at any time.
//
// Note: his full CV lists 76 peer-reviewed papers, 39 technical
// reports, and dozens of student theses supervised — this script
// seeds a substantial, representative selection rather than every
// single entry. Add the rest any time from Admin -> Research Papers.
//
// Usage:  node scripts/seedContent.js
// ---------------------------------------------------------------
const db = require('../config/db');

// ---- Profile / About ----
const profile = {
  full_name: 'Dr. G.V. Gopi',
  designation: 'Scientist - F & Professor, Endangered Species Management; Nodal Officer, Conservation Advisory and Policy Cell',
  institute: 'Wildlife Institute of India (an Autonomous Institute of the Ministry of Environment, Forest and Climate Change, Govt. of India)',
  address: 'Wildlife Institute of India, Post Box #18, Chandrabani, Dehradun 248001, Uttarakhand, India',
  phone: '+91-9412053644',
  email: 'gopigv@wii.gov.in',
  hero_tagline: 'Conservation ecologist working at the intersection of wetlands, the Himalaya, and the species that depend on them - 24+ years in wildlife research, teaching, and conservation policy.',
  bio:
`My lab's research focuses primarily on the ecology and dynamics of wildlife populations, especially in the context of management and conservation problems. My core interests lie in understanding more about Indian wetlands, the Indian Himalayan Region, and the rare and threatened species found in these habitats.

My investigations entail studying threatened faunal species and documenting ecological processes and patterns following human-wildlife interactions. As Nodal Officer of the Conservation Advisory and Policy Cell, I continue to offer critical decision support to several statutory bodies through science-based evidence, and work to promote the integration of biodiversity concerns into the environmental appraisal of development projects across India.

I am a member of various IUCN Species Survival Commissions and specialist groups, including the Crocodile Specialist Group, the Stork, Ibis and Spoonbill Specialist Group, the Commission on Education and Communication, the World Commission on Protected Areas, and the Commission on Ecosystem Management.

Over more than 24 years in wildlife conservation, my team and I have worked on the ecology of rare and threatened species and habitats across India - from coastal Odisha and Tamil Nadu to the forests and wetlands of the Eastern and Western Himalaya - addressing questions ranging from basic natural history to applied conservation policy. I have authored or co-authored 131 publications (76 peer-reviewed), 39 technical reports, and supervised more than 20 M.Sc. dissertations and several Ph.D. theses.

I am also involved in teaching subjects related to wildlife biology, protected area management, and wetland ecology and management at the postgraduate and Ph.D. levels (including as Course Director for the M.Sc. in Wildlife Sciences and the P.G. Diploma in Advanced Wildlife Management), and in training in-service forest officers from India and other Asian countries in wildlife management and wetland conservation. Outside of research, I enjoy travel and nature photography.`,
  research_interests: [
    'Conservation Ecology & Research',
    'Wetland Ecology, Conservation and Management',
    'Conservation Advisory and Policy',
    'Biodiversity Conservation and Protected Area Management',
    'Management Effectiveness Evaluation of Protected Areas',
    'Wildlife Conservation and Management Plans',
    'Ecosystem Services and Traditional Ecological Knowledge',
    'Biodiversity Impact Assessment and Mitigation Planning',
    'Coastal and Marine Biodiversity',
    'Human-Wildlife Interactions',
    'Himalayan Ecosystems'
  ],
  education: [
    { degree: 'Ph.D. in Wildlife Sciences', institution: 'Saurashtra University, Rajkot, India' },
    { degree: 'M.Sc. in Life Sciences (Animal Science Specialisation) - 5-Year Integrated Programme', institution: 'Bharathidasan University, Tiruchirappalli, India' },
    { degree: 'Recognised Ph.D. Guide', institution: 'Academy of Scientific and Innovative Research (AcSIR), Saurashtra University, and Forest Research Institute' }
  ],
  positions: [
    { title: 'Scientist - F & Professor, Wildlife Institute of India, Dehradun', period: '21 October 2021 - present' },
    { title: 'Scientist - E, Wildlife Institute of India, Dehradun', period: '01 January 2017 - 20 October 2021' },
    { title: 'Scientist - D, Wildlife Institute of India, Dehradun', period: '01 January 2013 - 31 December 2016' },
    { title: 'Scientist - C, Wildlife Institute of India, Dehradun', period: '15 October 2008 - 31 December 2012' },
    { title: 'Scientist - C, G.B. Pant Institute of Himalayan Environment and Development, North East Unit, Itanagar', period: '27 March 2007 - 13 October 2008' },
    { title: 'Senior Research Fellow, Wildlife Institute of India (colonial nesting birds, Bhitarkanika mangroves, Odisha)', period: '2006 - 2007' },
    { title: 'Junior Research Fellow, Wildlife Institute of India, Dehradun (colonial nesting birds, Bhitarkanika mangroves, Odisha)', period: '2004 - 2006' },
    { title: 'Technical Assistant, Wildlife Institute of India (marine turtle conservation genetics and incidental sea turtle capture studies, Odisha coast)', period: '2003 - 2004' },
    { title: 'Nodal Officer, Conservation Advisory and Policy Cell, WII', period: 'Current' }
  ],
  memberships: [
    'IUCN SSC Crocodile Specialist Group',
    'IUCN SSC Stork, Ibis and Spoonbill Specialist Group',
    'IUCN Commission on Education and Communication (CEC)',
    'IUCN World Commission on Protected Areas (WCPA)',
    'IUCN Commission on Ecosystem Management (CEM)',
    'Subject Editor, Nature Conservation & Check List',
    'Reviewer, Frontiers in Conservation Science, Journal of Applied Ecology, PeerJ, Mammalia, Austral Ecology, Animal Conservation, Journal of Threatened Taxa, Proceedings of the Zoological Society, Frontiers in Ecology and Evolution'
  ],
  affiliations: [
    { label: 'Wildlife Institute of India', url: 'https://www.wii.gov.in' },
    { label: 'Google Scholar', url: 'https://scholar.google.com/citations?user=TyPYTr4AAAAJ&hl=en' },
    { label: 'ResearchGate', url: 'https://www.researchgate.net/profile/Gopi-G-V-2' }
  ],
  profile_photo: null
};

const existingProfile = db.prepare('SELECT id FROM profile WHERE id = 1').get();
const profilePayload = {
  ...profile,
  research_interests: JSON.stringify(profile.research_interests),
  education: JSON.stringify(profile.education),
  positions: JSON.stringify(profile.positions),
  memberships: JSON.stringify(profile.memberships),
  affiliations: JSON.stringify(profile.affiliations)
};
if (existingProfile) {
  db.prepare(`
    UPDATE profile SET full_name=@full_name, designation=@designation, institute=@institute,
      address=@address, phone=@phone, email=@email, bio=@bio, research_interests=@research_interests,
      education=@education, positions=@positions, memberships=@memberships, affiliations=@affiliations,
      hero_tagline=@hero_tagline
    WHERE id = 1
  `).run(profilePayload);
} else {
  db.prepare(`
    INSERT INTO profile (id, full_name, designation, institute, address, phone, email, bio,
      research_interests, education, positions, memberships, affiliations, hero_tagline, profile_photo)
    VALUES (1, @full_name, @designation, @institute, @address, @phone, @email, @bio,
      @research_interests, @education, @positions, @memberships, @affiliations, @hero_tagline, @profile_photo)
  `).run(profilePayload);
}
console.log('Profile / About section seeded.');

// ---- Publications (a substantial selection of his peer-reviewed papers; his full CV lists 76) ----
const publications = [
  { authors: 'Ahmad, A. and Gopi, G.V.', title: 'Understanding multiscale and multi-species habitat selection by mammals in the Eastern Himalayan Biodiversity Hotspot', journal: 'Ecology and Evolution', year: 2025, volume_info: null, doi_url: 'https://doi.org/10.1002/ece3.71247' },
  { authors: 'Padhy, S.P., Vassa, C.N., Anand, D., Das, P., Jha, R.R.S., Das, A. and Gopi, G.V.', title: 'Herpetofauna diversity in and around Gautam Buddha and Koderma Wildlife Sanctuaries of Jharkhand, India', journal: 'Herpetology Notes', year: 2024, volume_info: '17: 639-652', doi_url: null },
  { authors: 'Sahu, K., Gopi, G.V. and Gupta, S.K.', title: 'Unveiling the genetic structure of pig population in a Himalayan state Uttarakhand through microsatellite and mitochondrial DNA analyses', journal: 'Tropical Animal Health and Production', year: 2024, volume_info: '56:183', doi_url: 'https://doi.org/10.1007/s11250-024-04035-6' },
  { authors: 'Ankit, K., Ahamad, M., Ranjan, V., Kumar, S., Hussain, S.A. and Gopi, G.V.', title: 'Observations on Indian Skimmer Rynchops albicollis Swainson, 1838 (Aves: Charadriiformes: Laridae) breeding colonies in Middle Ganges stretch, India', journal: 'Journal of Threatened Taxa', year: 2024, volume_info: '16(2): 24737-24745', doi_url: 'https://doi.org/10.11609/jott.8593.16.2.24737-24745' },
  { authors: 'Bhattacharya, M., Watham, T. and Gopi, G.V.', title: 'Damming a crane habitat: habitat conservation of Black-necked Cranes wintering in Zemithang Valley, Arunachal Pradesh, India', journal: 'Journal of the Bombay Natural History Society', year: 2024, volume_info: '121(1)', doi_url: 'https://doi.org/10.17087/jbnhs/2024/v121/147139' },
  { authors: 'Ahmad, A. and Gopi, G.V.', title: 'Site occupancy of select mammals in the tropical forest of Eastern Himalaya', journal: 'Frontiers in Ecology and Evolution', year: 2024, volume_info: '11:1106329', doi_url: 'https://doi.org/10.3389/fevo.2023.1106329' },
  { authors: 'Kaur, S., Gopi, G.V. and Uniyal, V.P.', title: 'Grouping and home-range of the Vulnerable Great Slaty Woodpecker Mulleripicus pulverulentus in the western Himalaya', journal: 'Indian BIRDS', year: 2024, volume_info: '19(6): 180-184', doi_url: null },
  { authors: 'Kaur, S., Gopi, G.V. and Uniyal, V.P.', title: 'Colour aberration in the Great Slaty Woodpecker Mulleripicus pulverulentus from Pawalgarh Conservation Reserve, Uttarakhand', journal: 'Indian BIRDS', year: 2023, volume_info: '19(4): 116-118', doi_url: null },
  { authors: 'Jha, R.R.S., Gopi, G.V., Chetri, D. and Nandha Kumar', title: "Rerouting railway would conserve India's gibbons", journal: 'Science', year: 2023, volume_info: 'Vol 381, Issue 6660, p. 843', doi_url: 'https://doi.org/10.1126/science.adj5002' },
  { authors: 'Deka, J.R., Ali, Sk.Z., Ahamad, M., Borah, P., Gopi, G.V., Badola, R. and Sharma, R.', title: 'Can Bengal Tiger (Panthera tigris tigris) endure the future climate and land use change scenario in the East Himalayan Region? Perspective from a multiple model framework', journal: 'Ecology and Evolution', year: 2023, volume_info: '13(8): e10340', doi_url: 'https://doi.org/10.1002/ece3.10340' },
  { authors: 'Kanagaraj, R., Joshi, B.D., De, R., Predit, M.A., Singh, S.K., Pandey, P., Kumar, V., Sharma, V., Kumar, M., Matura, R., Pandav, B., Nigam, P., Sharma, R., Habib, B., Gopi, G.V., Trabucco, A., Wiegand, T. and Goyal, S.P.', title: 'Predicting the impact of climate change on range and genetic diversity patterns of the endangered endemic Nilgiri tahr (Nilgiritragus hylocrius) in the western Ghats, India', journal: 'Landscape Ecology', year: 2023, volume_info: '38: 2085-2101', doi_url: null },
  { authors: 'Ahmad, A., Kanagaraj, R. and Gopi, G.V.', title: 'Wildlife habitat mapping using Sentinel-2 imagery of Mehao Wildlife Sanctuary, Arunachal Pradesh, India', journal: 'Heliyon', year: 2023, volume_info: '9(3): e13799', doi_url: 'https://doi.org/10.1016/j.heliyon.2023.e13799' },
  { authors: 'Gitima, D., Selvan, K.M., Lahkar, B.P. and Gopi, G.V.', title: 'Effectiveness of physical barriers in mitigating human-elephant negative interactions in North-East India', journal: 'Frontiers in Conservation Science', year: 2022, volume_info: '3:956568', doi_url: 'https://doi.org/10.3389/fcosc.2022.956568' },
  { authors: 'Frank, S.J.D., Gopi, G.V., Lakshminarayanan, N. and Pandav, B.', title: 'Factors influencing occurrence and species richness of heronries in wetlands of Tamil Nadu', journal: 'Wetlands', year: 2022, volume_info: '42, 11', doi_url: 'https://doi.org/10.1007/s13157-022-01531-z' },
  { authors: 'Devi, A., Hussain, S.A., Sharma, M., Gopi, G.V. and Badola, R.', title: 'Analysis of park-people relationship and dependence of forest-fringe communities on Corbett Tiger Reserve, India', journal: 'Scientific Reports', year: 2022, volume_info: '12:482', doi_url: 'https://doi.org/10.1038/s41598-021-04295-4' },
  { authors: 'Frank, S.J.D., Gopi, G.V. and Pandav, B.', title: 'Heronry distribution and site preference dynamics of tree-nesting colonial waterbirds in Tamil Nadu', journal: 'PeerJ', year: 2021, volume_info: '9:e12256', doi_url: 'https://doi.org/10.7717/peerj.12256' },
  { authors: 'Arya, S.K. and Gopi, G.V.', title: 'Influence of season and habitat on birds in a mid-altitudinal village ecosystem of Kailash Sacred Landscape-India', journal: 'Environmental Challenges', year: 2021, volume_info: 'Vol 5', doi_url: 'https://doi.org/10.1016/j.envc.2021.100317' },
  { authors: 'Arya, S.K., Rawat, G.S. and Gopi, G.V.', title: 'Distribution and Abundance of Raptors in Kailash Sacred Landscape, Western Himalaya, India', journal: 'Proceedings of the Zoological Society', year: 2021, volume_info: '74: 327-338', doi_url: 'https://doi.org/10.1007/s12595-021-00377-3' },
  { authors: 'Frank, S.J.D., Gopi, G.V., Sankar, K. and Hussain, S.A.', title: 'Dry season resource selection among sympatric ungulates in a tropical coastal landscape: implications for conservation and management', journal: 'Tropical Ecology', year: 2021, volume_info: '62: 418-426', doi_url: 'https://doi.org/10.1007/s42965-021-00156-3' },
  { authors: 'Arya, S.K. and Gopi, G.V.', title: 'An annotated bird checklist of community-managed lands in Kailash Sacred Landscape-India, Kumaon Himalaya', journal: 'Check List', year: 2021, volume_info: '17(2): 365-383', doi_url: 'https://doi.org/10.15560/17.2.365' },
  { authors: 'Bhattacharya, M., Adhikari, B.S. and Gopi, G.V.', title: 'Tawny Fish-owl Ketupa flavipes Hodgson, 1836 (Aves: Strigiformes: Strigidae): recent record from Arunachal Pradesh, India', journal: 'Journal of Threatened Taxa', year: 2021, volume_info: '13: 17837-17840', doi_url: null },
  { authors: 'Johnson, J.A., Watham, T., Gopi, G.V. and Sivakumar, K.', title: 'Development of habitat suitability criteria for conservation of the black-necked crane in Nyamjang Chu River in eastern Himalaya, India in connection with a proposed hydropower dam', journal: 'River Research and Applications', year: 2020, volume_info: null, doi_url: 'https://doi.org/10.1002/rra.3752' },
  { authors: 'Noor, A., Mir, Z.R., Gopi, G.V. and Habib, B.', title: 'Density of leopard in a moist-temperate forest of western Himalaya, India', journal: 'Tropical Ecology', year: 2020, volume_info: null, doi_url: 'https://doi.org/10.1007/s42965-020-00090-w' },
  { authors: 'Khwaja, H., Buchan, C., Gopi, G.V. et al.', title: 'Pangolins in global camera trap data: Implications for ecological monitoring', journal: 'Global Ecology and Conservation', year: 2019, volume_info: '20: e00769', doi_url: 'https://doi.org/10.1016/j.gecco.2019.e00769' },
  { authors: 'Kanagaraj, R., Araujo, M.B., Barman, R., Davidar, P., Digal, R., Goyal, S.P. et al. (incl. Gopi, G.V.)', title: 'Predicting range shifts of Asian elephants under global change', journal: 'Diversity and Distributions', year: 2019, volume_info: '25: 822-838', doi_url: null },
  { authors: 'Choudhary, S., Choudhury, B.C. and Gopi, G.V.', title: 'Spatio-temporal partitioning between two sympatric crocodilians (Gavialis gangeticus & Crocodylus palustris) in Katarniaghat Wildlife Sanctuary, India', journal: 'Aquatic Conservation: Marine and Freshwater Ecosystems', year: 2018, volume_info: '28: 1067-1076', doi_url: null },
  { authors: 'Choudhary, S., Choudhury, B.C. and Gopi, G.V.', title: 'Differential response to disturbance factors for the population of sympatric crocodilians (Gavialis gangeticus and Crocodylus palustris) in Katarniaghat Wildlife Sanctuary, India', journal: 'Aquatic Conservation: Marine and Freshwater Ecosystems', year: 2017, volume_info: '27: 946-952', doi_url: null },
  { authors: 'Mir, Z.R., Noor, A., Habib, B. and Gopi, G.V.', title: 'Seasonal population density and winter survival strategies of endangered Kashmir gray langur (Semnopithecus ajax) in Dachigam National Park, Kashmir, India', journal: 'SpringerPlus', year: 2015, volume_info: '4:562', doi_url: 'https://doi.org/10.1186/s40064-015-1366-z' },
  { authors: 'Mir, Z.R., Noor, A., Habib, B. and Gopi, G.V.', title: 'Attitudes of local people toward wildlife conservation: a case study from the Kashmir Valley', journal: 'Mountain Research and Development', year: 2015, volume_info: '35(4): 392-400', doi_url: null },
  { authors: 'Gopi, G.V. and Hussain, S.A. (Eds.)', title: 'Waterbirds of India', journal: 'ENVIS Bulletin: Wildlife & Protected Areas, Vol. 16, Wildlife Institute of India', year: 2015, volume_info: '368 pp.', doi_url: null },
  { authors: 'Lyngdoh, S., Gopi, G.V., Selvan, K.M. and Habib, B.', title: 'Effects of interactions among ethnic communities, livestock and wild dogs in Arunachal Pradesh', journal: 'European Journal of Wildlife Research', year: 2014, volume_info: '60: 771-780', doi_url: null },
  { authors: 'Selvan, K.M., Lyngdoh, S., Habib, B. and Gopi, G.V.', title: 'Population density and abundance of sympatric large carnivores in the lowland tropical evergreen forest of Indian Eastern Himalayas', journal: 'Mammalian Biology', year: 2014, volume_info: '79(4): 254-258', doi_url: null },
  { authors: 'Selvan, K.M. and Gopi, G.V. and Hussain, S.A.', title: 'Dietary preference of the Asiatic wild dog (Cuon alpinus)', journal: 'Mammalian Biology', year: 2013, volume_info: '78: 486-489', doi_url: null },
  { authors: 'Selvan, K.M., Gopi, G.V., Lyngdoh, S., Habib, B. and Hussain, S.A.', title: 'Prey selection and food habits of three sympatric large carnivores in a tropical lowland forest of the Eastern Himalayan Biodiversity Hotspot', journal: 'Mammalian Biology', year: 2013, volume_info: '78: 296-303', doi_url: null },
  { authors: 'Gopi, G.V. and Pandav, B.', title: 'Ecology of a near-threatened colonial waterbird Black-headed Ibis Threskiornis melanocephalus at Bhitarkanika mangroves, Odisha', journal: 'Journal of the Bombay Natural History Society', year: 2012, volume_info: '109(1&2): 101-110', doi_url: null },
  { authors: 'Dollo, M., Gopi, G.V., Teegalapalli, K. and Mazumdar, K.', title: 'Conservation of Orange-Bellied Himalayan Squirrel by Traditional Knowledge System: A Case Study from Arunachal Pradesh, India', journal: 'Oryx', year: 2010, volume_info: '44: 573-576', doi_url: null },
  { authors: 'Gopi, G.V., Pandav, B. and Angom, S.', title: 'Aspects of nesting biology of Crocodylus porosus at Bhitarkanika, Orissa, Eastern India', journal: 'Journal of the Bombay Natural History Society', year: 2007, volume_info: '104(3): 328-333', doi_url: null }
];

const insertPub = db.prepare(`
  INSERT INTO publications (authors, title, journal, year, volume_info, doi_url, featured)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const pubCount = db.prepare('SELECT COUNT(*) AS c FROM publications').get().c;
if (pubCount === 0) {
  const featuredTitles = new Set(["Rerouting railway would conserve India's gibbons"]);
  publications.forEach(p => {
    insertPub.run(p.authors, p.title, p.journal, p.year, p.volume_info, p.doi_url,
      featuredTitles.has(p.title) ? 1 : 0);
  });
  console.log(`Seeded ${publications.length} publications (a substantial selection - his full CV lists 76 peer-reviewed papers).`);
} else {
  console.log('Publications table already has data - skipped (delete rows via admin panel first if you want to reseed).');
}

// ---- Awards, Grants & Honours (from his official CV) ----
const awards = [
  { title: 'Netherlands Fellowship Programme', awarding_body: 'Centre for Development Innovation, Wageningen University, Netherlands', year: 2017, description: 'Awarded to attend the international course on "Wetlands, Integrated Water Resources Management and Food Security", held 5-23 June 2017.' },
  { title: 'GIZ Capacity Development Programme, Bangkok', awarding_body: 'GIZ, Germany', year: 2016, description: 'Supported to attend a capacity development programme for training and learning organisations working on coastal and marine biodiversity and protected areas, including e-learning methods.' },
  { title: 'ICIMOD Regional Orientation on Long-Term Environmental and Socio-Ecological Monitoring', awarding_body: 'International Centre for Integrated Mountain Development (ICIMOD), Nepal', year: 2016, description: 'Supported to attend training in Pokhara, Nepal, under the Kailash Sacred Landscape Conservation and Development Initiative.' },
  { title: 'ICIMOD Gender Integrated Planning Course', awarding_body: 'International Centre for Integrated Mountain Development (ICIMOD), Kathmandu', year: 2014, description: 'Supported to attend the Gender Integrated Planning Course as part of the Kailash Sacred Landscape Conservation and Development Initiative (KSLCDI) project.' },
  { title: 'World Bank Capacity Building Fellowship, University of British Columbia', awarding_body: 'World Bank / BCRLI Project', year: 2013, description: 'Visited the University of British Columbia, Vancouver, for a 45-day capacity-building programme under the BCRLI Project.' },
  { title: 'DST-SERC Research Grant (Co-Investigator)', awarding_body: 'Department of Science & Technology, Government of India', year: 2010, description: 'Received a research grant of INR 37.8 lakh as Co-Investigator.' },
  { title: 'DST-SERC Research Grant (Principal Investigator)', awarding_body: 'Department of Science & Technology, Government of India', year: 2009, description: 'Received a research grant of INR 31.4 lakh as Principal Investigator.' },
  { title: 'Rufford Small Grant', awarding_body: 'Rufford Foundation, UK', year: 2009, description: 'Awarded GBP 6,000 for the project "Conserving the endangered Asiatic Wild Dog Cuon alpinus in Western Arunachal Pradesh".' },
  { title: 'Best Photograph Award', awarding_body: 'XXIII Annual Research Seminar, Wildlife Institute of India', year: 2009, description: "Awarded at the Institute's annual research seminar, 20 September 2009." },
  { title: 'Best Photograph Award', awarding_body: 'XX Annual Research Seminar, Wildlife Institute of India', year: 2006, description: "Awarded at the Institute's annual research seminar, 22 September 2006." },
  { title: 'Best Presentation Award', awarding_body: 'XX Annual Research Seminar, Wildlife Institute of India', year: 2006, description: "Awarded at the Institute's annual research seminar, 22 September 2006." },
  { title: 'International Sea Turtle Society Travel Grant', awarding_body: 'International Sea Turtle Society', year: 2003, description: 'Received a travel grant of $500 to present research on sea turtle-fisheries interactions.' }
];
const awardCount = db.prepare('SELECT COUNT(*) AS c FROM awards').get().c;
if (awardCount === 0) {
  const insertAward = db.prepare('INSERT INTO awards (title, awarding_body, year, description) VALUES (?, ?, ?, ?)');
  awards.forEach(a => insertAward.run(a.title, a.awarding_body, a.year, a.description));
  console.log(`Seeded ${awards.length} awards/honours.`);
} else {
  console.log('Awards table already has data - skipped.');
}

// ---- Achievements: key roles, committees, and career milestones ----
const achievements = [
  { title: 'Nodal Officer, Conservation Advisory and Policy Cell, WII', year: null, description: 'Provides science-based decision support to statutory bodies reviewing development projects for their impact on wildlife and protected areas across India.' },
  { title: 'Member, IUCN Species Survival Commission specialist groups', year: null, description: 'Active member of the Crocodile Specialist Group; the Stork, Ibis and Spoonbill Specialist Group; the Commission on Education and Communication; the World Commission on Protected Areas; and the Commission on Ecosystem Management.' },
  { title: '24+ years of contribution to wildlife conservation science', year: null, description: '131 publications (76 peer-reviewed), 39 technical reports, and 17 years of postgraduate teaching spanning Indian wetlands, the Himalaya, and coastal ecosystems.' },
  { title: 'Course Director, M.Sc. in Wildlife Sciences', year: 2017, description: 'Led the XVI batch of the M.Sc. in Wildlife Sciences programme (2017-2019) at the Wildlife Institute of India; also served as Associate Course Director for the XV batch and Course Director (I/C) for the XII batch.' },
  { title: 'Associate Course Director, 44th P.G. Diploma in Advanced Wildlife Management', year: 2023, description: 'Coordinated the international exposure tour for Officer Trainees to Protected Areas and Game Reserves of South Africa.' },
  { title: 'Led resolution of livestock-killing crisis, Manipur', year: 2019, description: 'In January 2019, led a WII team to investigate and resolve the mysterious killing of livestock in Manipur, defusing a panic situation in the state - formally appreciated by the Government of Manipur.' },
  { title: 'Member, National Board for Wildlife (NBWL) sub-committees', year: null, description: 'Served on multiple Standing Committee sub-committees for the National Board for Wildlife, including reviews of infrastructure projects within Rajaji Tiger Reserve (Uttarakhand), Etalin HEP and the Dambuen Bruni road (Arunachal Pradesh), Karlapat and Kapilash Wildlife Sanctuaries (Odisha), and Shikari Devi Wildlife Sanctuary (Himachal Pradesh).' },
  { title: 'Member, Central Empowered Committee (CEC) proceedings', year: null, description: "Represented the Director, WII, at Hon'ble Central Empowered Committee (constituted by the Supreme Court of India) meetings concerning the Laldhang-Chillarkhal Road within Rajaji Tiger Reserve and Pakhro Safari in Corbett Tiger Reserve, Uttarakhand." },
  { title: 'Member, Management Effectiveness Evaluation Committees', year: null, description: 'Team member for Management Effectiveness Evaluation of both terrestrial and coastal/marine Protected Areas in India.' },
  { title: 'Member, Tamil Nadu Forest Policy 2025 Drafting Committee', year: 2025, description: 'Contributed to drafting the Tamil Nadu Forest Policy, 2025.' },
  { title: 'WII representative, State Boards for Wildlife', year: null, description: 'Represented the Wildlife Institute of India on the State Boards for Wildlife of Arunachal Pradesh and Tripura.' }
];
const achCount = db.prepare('SELECT COUNT(*) AS c FROM achievements').get().c;
if (achCount === 0) {
  const insertAch = db.prepare('INSERT INTO achievements (title, year, description, sort_order) VALUES (?, ?, ?, ?)');
  achievements.forEach((a, i) => insertAch.run(a.title, a.year, a.description, i));
  console.log(`Seeded ${achievements.length} achievements. Add photos to these from the admin dashboard any time.`);
} else {
  console.log('Achievements table already has data - skipped.');
}

// ---- Events & Contributions: a sample of real conferences/presentations from his CV ----
const events = [
  { title: '9th World Conference on Mountain Ungulates', event_type: 'conference', status: 'past', location: 'Dushanbe, Tajikistan', event_date: '2024-10-01', end_date: null, description: 'Presented "Monitoring Ungulates in the Eastern Himalaya: Way Forward for Conservation and Management" and co-presented "Walking the Trails of the Mishmi Takin".' },
  { title: '9th International Woodpecker Conference', event_type: 'conference', status: 'past', location: 'Puerto Iguazu, Argentina', event_date: '2024-08-11', end_date: null, description: 'Co-presented "Assessing the niche overlap of foraging niches and nesting niches among picids in western Himalaya" with S. Kaur and V.P. Uniyal.' },
  { title: '6th Asian Primates Symposium & 5th Asian (Indochinese) Primates Conservation Symposium', event_type: 'conference', status: 'past', location: 'Institute of Eastern Himalaya Biodiversity Research, Dali University, Yunnan, China', event_date: '2018-10-19', end_date: '2018-10-23', description: 'Participated and presented research on Eastern Himalayan biodiversity and primate conservation.' },
  { title: 'Association for Tropical Biology and Conservation Meeting', event_type: 'conference', status: 'past', location: 'Kuching, Sarawak, Malaysia', event_date: '2018-07-01', end_date: '2018-07-05', description: 'Participated and presented alongside A. Adhikarimayum.' },
  { title: 'First International Conference in Indian Ornithology (ICIO 2011)', event_type: 'conference', status: 'past', location: 'India', event_date: '2011-11-19', end_date: '2011-11-23', description: 'Presented two papers: on foraging behaviour of sympatric kingfishers in Bhitarkanika mangroves, and on the ecology of the Black-headed Ibis at Bhitarkanika.' },
  { title: 'International Exposure Tour, 44th P.G. Diploma in Advanced Wildlife Management', event_type: 'teaching', status: 'past', location: 'Protected Areas and Game Reserves, South Africa', event_date: '2023-01-01', end_date: null, description: 'Coordinated the international exposure tour for Officer Trainees of the 44th Post Graduate Diploma Course in Advanced Wildlife Management.' },
  { title: 'International Training on Wetlands, Integrated Water Resources Management and Food Security', event_type: 'workshop', status: 'past', location: 'Centre for Development Innovation, Wageningen University, Netherlands', event_date: '2017-06-05', end_date: '2017-06-23', description: 'Attended under the Netherlands Fellowship Programme.' }
];
const eventCount = db.prepare('SELECT COUNT(*) AS c FROM events').get().c;
if (eventCount === 0) {
  const insertEvent = db.prepare(`
    INSERT INTO events (title, event_type, status, location, event_date, end_date, description, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  events.forEach((e, i) => insertEvent.run(
    e.title, e.event_type, e.status, e.location, e.event_date, e.end_date, e.description, i
  ));
  console.log(`Seeded ${events.length} events. Add photos/videos to these from the admin dashboard any time.`);
} else {
  console.log('Events table already has data - skipped.');
}

console.log('\nSeeding complete. Log in to /admin to add photos, videos, and any additional publications, awards, achievements or events.\n');
