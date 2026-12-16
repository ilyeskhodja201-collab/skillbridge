/**
 * data.js - Données de démonstration SkillBridge
 * ------------------------------------------------
 * Ces données servent pour le MVP (mode démo).
 * Elles sont copiées dans le localStorage au premier lancement.
 * Plus tard, on pourra remplacer cette source par Supabase.
 */

const SKILLBRIDGE_DEMO_DATA = {
  // Utilisateurs de démo (mot de passe simple pour le hackathon)
  users: [
    {
      id: "u_student_1",
      role: "student",
      name: "Nadia Benali",
      email: "nadia@student.com",
      password: "demo123",
      avatar: "NB",
      headline: "Étudiante en Licence Génie Industriel",
      location: "Lyon, France"
    },
    {
      id: "u_company_1",
      role: "company",
      name: "Atlas Tech Industries",
      email: "contact@atlastech.com",
      password: "demo123",
      avatar: "AT",
      headline: "Industrie & systèmes embarqués",
      location: "Lyon, France"
    },
    {
      id: "u_university_1",
      role: "university",
      name: "Université Lyon Tech",
      email: "referent@lyontech.fr",
      password: "demo123",
      avatar: "UL",
      headline: "Suivi pédagogique et insertion",
      location: "Lyon, France"
    },
    {
      id: "u_alumni_1",
      role: "alumni",
      name: "Yassine El Amrani",
      email: "yassine@alumni.com",
      password: "demo123",
      avatar: "YA",
      headline: "Ingénieur systèmes embarqués",
      location: "Grenoble, France"
    }
  ],

  // Profils détaillés par rôle
  studentProfiles: [
    {
      userId: "u_student_1",
      degree: "Licence Génie Industriel",
      specialty: "Automatisation et systèmes",
      experience: "Stage 6 semaines en maintenance industrielle (2025).",
      objective: "Devenir ingénieur systèmes embarqués",
      skills: ["C", "Bases électronique", "Automatisme", "Gestion de projet", "Capteurs"],
      projects: [
        "Prototype de capteur de température connecté (Arduino)",
        "Mini-ligne de tri automatisée (TP)"
      ],
      lookingFor: "Stage / alternance systèmes embarqués"
    }
  ],

  companyProfiles: [
    {
      userId: "u_company_1",
      companyName: "Atlas Tech Industries",
      sector: "Industrie & IoT",
      size: "120 salariés",
      about: "Entreprise lyonnaise spécialisée dans les solutions industrielles connectées.",
      website: "https://atlastech.example"
    }
  ],

  universityProfiles: [
    {
      userId: "u_university_1",
      institutionName: "Université Lyon Tech",
      department: "Génie Industriel",
      about: "Accompagnement des étudiants vers l'emploi et suivi des compétences."
    }
  ],

  alumniProfiles: [
    {
      userId: "u_alumni_1",
      degree: "Licence Génie Industriel",
      currentRole: "Ingénieur systèmes embarqués",
      company: "NovaIoT",
      yearsExperience: 4,
      skills: ["C", "STM32", "RTOS", "I2C/SPI", "Linux embarqué"],
      mentoring: true,
      bio: "Ancien étudiant en Génie Industriel, aujourd'hui ingénieur embarqué. Disponible pour mentorat."
    }
  ],

  // Offres (réalistes et cohérentes avec le profil de Nadia)
  offers: [
    {
      id: "off_1",
      companyId: "u_company_1",
      companyName: "Atlas Tech Industries",
      title: "Stage - Assistant ingénieur systèmes embarqués",
      type: "Stage",
      location: "Lyon",
      duration: "4 à 6 mois",
      description: "Participation au développement de firmware pour capteurs industriels. Tests, documentation et intégration sur microcontrôleur.",
      skills: ["C", "Microcontrôleurs", "STM32", "Capteurs", "Git"],
      status: "open",
      createdAt: "2026-04-01"
    },
    {
      id: "off_2",
      companyId: "u_company_1",
      companyName: "Atlas Tech Industries",
      title: "Stage - Automatisation & IoT industriel",
      type: "Stage",
      location: "Lyon",
      duration: "3 mois",
      description: "Mise en place de capteurs connectés sur une ligne de production et collecte de données.",
      skills: ["Automatisme", "Capteurs", "IoT", "Python", "Électronique"],
      status: "open",
      createdAt: "2026-04-03"
    },
    {
      id: "off_3",
      companyId: "u_company_2",
      companyName: "NovaIoT",
      title: "Alternance - Développeur junior IoT embarqué",
      type: "Alternance",
      location: "Grenoble",
      duration: "12 mois",
      description: "Développement de prototypes IoT, communication capteurs et suivi qualité firmware.",
      skills: ["C", "RTOS", "STM32", "I2C/SPI", "Linux embarqué"],
      status: "open",
      createdAt: "2026-04-05"
    }
  ],

  // Candidatures de démo
  applications: [
    {
      id: "app_1",
      offerId: "off_1",
      studentId: "u_student_1",
      companyId: "u_company_1",
      status: "Envoyée",
      message: "Bonjour, je suis en Licence Génie Industriel et je souhaite évoluer vers les systèmes embarqués. Mon projet capteurs correspond bien à votre offre.",
      createdAt: "2026-04-10"
    }
  ]
};