import type { FormField, FormSchema, VisibilityRule } from "./field-types";
import { defaultSettings } from "./field-types";

export type TemplateCategory =
  | "Contact"
  | "RH"
  | "Événement"
  | "Satisfaction"
  | "Lead"
  | "Éducation"
  | "Santé"
  | "E-commerce"
  | "Interne";

export interface FormTemplate {
  slug: string;
  name: string;
  category: TemplateCategory;
  description: string;
  highlights: string[];
  iconName:
    | "MessageSquare"
    | "Briefcase"
    | "Calendar"
    | "Smile"
    | "Rocket"
    | "GraduationCap"
    | "Sparkles"
    | "ShoppingBag"
    | "Stethoscope"
    | "Bug";
  accent: string; // tailwind from-/to- gradient
  title: string; // form title shown in preview / used when cloning
  formDescription: string;
  fields: FormField[];
}

let counter = 0;
function fid(slug: string, key: string) {
  counter += 1;
  return `${slug}__${key}__${counter}`;
}

function mk(
  slug: string,
  key: string,
  type: FormField["type"],
  label: string,
  overrides: Partial<Omit<FormField, "id" | "type" | "label">> = {},
): FormField {
  return {
    id: fid(slug, key),
    type,
    label,
    required: false,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------

function tContactPro(): FormTemplate {
  const slug = "contact-pro";
  const subject = mk(slug, "subject", "dropdown", "Sujet de votre message", {
    options: ["Question commerciale", "Support technique", "Partenariat", "Presse / Média"],
    required: true,
  });
  return {
    slug,
    name: "Contact client",
    category: "Contact",
    description:
      "Un formulaire de contact moderne avec routage du sujet et qualification de la source.",
    highlights: ["Email validé", "Source d'acquisition", "Option « Autre »"],
    iconName: "MessageSquare",
    accent: "from-blue-500/20 to-blue-500/0",
    title: "Contactez notre équipe",
    formDescription:
      "Une question, un projet ? Laissez-nous un mot, nous revenons vers vous sous 24 h.",
    fields: [
      mk(slug, "name", "short_text", "Votre nom", { required: true, placeholder: "Jane Doe" }),
      mk(slug, "email", "email", "Email professionnel", { required: true }),
      subject,
      mk(slug, "message", "paragraph", "Votre message", {
        required: true,
        placeholder: "Décrivez votre demande…",
      }),
      mk(slug, "source", "checkboxes", "Comment nous avez-vous connus ?", {
        options: ["Moteur de recherche", "Recommandation", "Réseaux sociaux", "Événement"],
        allowOther: true,
      }),
    ],
  };
}

function tJobApplication(): FormTemplate {
  const slug = "candidature-emploi";
  const role = mk(slug, "role", "dropdown", "Poste visé", {
    options: [
      "Stagiaire",
      "Développeur Junior",
      "Développeur Senior",
      "Product Manager",
      "Designer",
    ],
    required: true,
  });
  const expRule: VisibilityRule = {
    fieldId: role.id,
    operator: "not_equals",
    value: "Stagiaire",
  };
  return {
    slug,
    name: "Candidature à un poste",
    category: "RH",
    description:
      "Collectez les candidatures avec qualification par poste et expérience conditionnelle.",
    highlights: ["Logique conditionnelle", "Multi-compétences", "Email validé"],
    iconName: "Briefcase",
    accent: "from-violet-500/20 to-violet-500/0",
    title: "Rejoignez notre équipe",
    formDescription:
      "Quelques questions pour mieux vous connaître. Vous pourrez joindre votre CV par email ensuite.",
    fields: [
      mk(slug, "fullname", "short_text", "Nom complet", { required: true }),
      mk(slug, "email", "email", "Email", { required: true }),
      role,
      mk(slug, "experience", "dropdown", "Années d'expérience", {
        options: ["1-2 ans", "3-5 ans", "6-10 ans", "10+ ans"],
        visibleIf: expRule,
        required: true,
      }),
      mk(slug, "skills", "checkboxes", "Compétences clés", {
        options: ["TypeScript", "React", "Node.js", "Design UI", "SQL", "DevOps"],
        allowOther: true,
      }),
      mk(slug, "motivation", "paragraph", "Pourquoi vous, pourquoi nous ?", {
        required: true,
        placeholder: "Quelques lignes suffisent…",
      }),
    ],
  };
}

function tEvent(): FormTemplate {
  const slug = "inscription-evenement";
  return {
    slug,
    name: "Inscription événement",
    category: "Événement",
    description: "Pour conférences, ateliers et meetups — avec préférences alimentaires.",
    highlights: ["Sélecteur de date", "Ateliers au choix", "Restrictions alimentaires"],
    iconName: "Calendar",
    accent: "from-amber-500/25 to-amber-500/0",
    title: "Inscription à l'événement",
    formDescription:
      "Réservez votre place et choisissez vos ateliers. Une confirmation vous sera envoyée par email.",
    fields: [
      mk(slug, "fullname", "short_text", "Nom complet", { required: true }),
      mk(slug, "email", "email", "Email", { required: true }),
      mk(slug, "company", "short_text", "Entreprise / Organisation"),
      mk(slug, "day", "date", "Jour de présence", { required: true }),
      mk(slug, "workshop", "multiple_choice", "Atelier préféré", {
        options: ["Design Systems", "DevOps moderne", "Data & IA", "Croissance produit"],
        required: true,
      }),
      mk(slug, "diet", "checkboxes", "Restrictions alimentaires", {
        options: ["Végétarien", "Végan", "Sans gluten", "Sans lactose"],
        allowOther: true,
        otherLabel: "Autre (préciser)",
      }),
    ],
  };
}

function tNps(): FormTemplate {
  const slug = "satisfaction-nps";
  const score = mk(slug, "score", "rating", "Recommanderiez-vous notre service ?", {
    max: 10,
    required: true,
    description: "0 = pas du tout, 10 = absolument",
  });
  const lowRule: VisibilityRule = {
    fieldId: score.id,
    operator: "contains",
    value: "6", // shown when score textually contains <=6; demo only
  };
  // Use is_not_empty + a follow-up that always appears for low; simpler: ask reason as optional.
  void lowRule;
  return {
    slug,
    name: "Satisfaction client (NPS)",
    category: "Satisfaction",
    description: "Mesurez votre NPS et collectez le verbatim qui fait la différence.",
    highlights: ["Notation /10", "Segment client", "Verbatim libre"],
    iconName: "Smile",
    accent: "from-emerald-500/20 to-emerald-500/0",
    title: "Votre avis compte",
    formDescription: "Deux minutes pour nous aider à nous améliorer. Merci !",
    fields: [
      score,
      mk(slug, "segment", "dropdown", "Vous êtes plutôt…", {
        options: ["Particulier", "TPE / PME", "Grand compte", "Agence"],
        required: true,
      }),
      mk(slug, "reason", "paragraph", "Pourquoi cette note ?", {
        placeholder: "Ce qui vous a marqué, en positif comme en négatif…",
      }),
      mk(slug, "followup", "multiple_choice", "Acceptez-vous d'être recontacté ?", {
        options: ["Oui, avec plaisir", "Non merci"],
      }),
    ],
  };
}

function tDemo(): FormTemplate {
  const slug = "lead-saas";
  return {
    slug,
    name: "Demande de démo SaaS",
    category: "Lead",
    description: "Qualifiez vos prospects en quelques clics avant le rendez-vous.",
    highlights: ["Email pro", "Taille entreprise", "Date souhaitée"],
    iconName: "Rocket",
    accent: "from-sky-500/20 to-sky-500/0",
    title: "Réservez une démo personnalisée",
    formDescription: "Un expert produit vous montrera la plateforme en 30 minutes.",
    fields: [
      mk(slug, "name", "short_text", "Nom complet", { required: true }),
      mk(slug, "email", "email", "Email professionnel", { required: true }),
      mk(slug, "company", "short_text", "Entreprise", { required: true }),
      mk(slug, "size", "dropdown", "Taille de l'entreprise", {
        options: ["1-10", "11-50", "51-200", "201-1000", "1000+"],
        required: true,
      }),
      mk(slug, "needs", "checkboxes", "Vos priorités", {
        options: [
          "Automatiser un processus",
          "Centraliser les données",
          "Améliorer la collaboration",
          "Réduire les coûts",
        ],
        allowOther: true,
      }),
      mk(slug, "when", "date", "Date souhaitée pour la démo", { required: true }),
    ],
  };
}

function tCourse(): FormTemplate {
  const slug = "inscription-cours";
  const level = mk(slug, "level", "dropdown", "Niveau", {
    options: ["Débutant", "Intermédiaire", "Avancé"],
    required: true,
  });
  return {
    slug,
    name: "Inscription formation",
    category: "Éducation",
    description: "Idéal pour bootcamps, cours du soir, MOOC payants.",
    highlights: ["Niveau & modules", "Logique conditionnelle", "Profil"],
    iconName: "GraduationCap",
    accent: "from-orange-500/20 to-orange-500/0",
    title: "Inscription à la formation",
    formDescription: "Renseignez votre profil pour que nous puissions adapter le parcours.",
    fields: [
      mk(slug, "fullname", "short_text", "Nom complet", { required: true }),
      mk(slug, "email", "email", "Email", { required: true }),
      level,
      mk(slug, "experience", "paragraph", "Décrivez votre expérience pro", {
        required: true,
        visibleIf: { fieldId: level.id, operator: "equals", value: "Avancé" },
      }),
      mk(slug, "modules", "checkboxes", "Modules souhaités", {
        options: ["Fondamentaux", "Pratique guidée", "Projet capstone", "Coaching individuel"],
      }),
      mk(slug, "start", "date", "Date de démarrage souhaitée"),
    ],
  };
}

function tFeedback(): FormTemplate {
  const slug = "feedback-produit";
  return {
    slug,
    name: "Feedback produit",
    category: "Satisfaction",
    description: "Recueillez l'avis de vos utilisateurs sur l'expérience et les fonctionnalités.",
    highlights: ["Double notation", "Backlog co-construit", "Option « Autre »"],
    iconName: "Sparkles",
    accent: "from-pink-500/20 to-pink-500/0",
    title: "Aidez-nous à améliorer le produit",
    formDescription: "Vos retours alimentent directement notre roadmap.",
    fields: [
      mk(slug, "ux", "rating", "Note d'expérience utilisateur", { max: 5, required: true }),
      mk(slug, "perf", "rating", "Note de performance", { max: 5, required: true }),
      mk(slug, "wishlist", "checkboxes", "Fonctionnalités à prioriser", {
        options: [
          "Mode hors ligne",
          "Intégrations supplémentaires",
          "Notifications avancées",
          "Tableaux de bord personnalisables",
        ],
        allowOther: true,
      }),
      mk(slug, "comments", "paragraph", "Commentaires libres"),
    ],
  };
}

function tOrder(): FormTemplate {
  const slug = "commande-rapide";
  return {
    slug,
    name: "Pré-commande produit",
    category: "E-commerce",
    description: "Préparez le lancement et mesurez l'intérêt avant ouverture des ventes.",
    highlights: ["Choix produit", "Taille", "Email + livraison"],
    iconName: "ShoppingBag",
    accent: "from-rose-500/20 to-rose-500/0",
    title: "Réservez votre exemplaire",
    formDescription: "Les pré-commandes sont expédiées en priorité.",
    fields: [
      mk(slug, "product", "dropdown", "Produit", {
        options: ["Édition Standard", "Édition Premium", "Édition Collector"],
        required: true,
      }),
      mk(slug, "size", "multiple_choice", "Taille", {
        options: ["S", "M", "L", "XL"],
        required: true,
      }),
      mk(slug, "interest", "rating", "Votre niveau d'intérêt", { max: 5 }),
      mk(slug, "email", "email", "Email", { required: true }),
      mk(slug, "delivery", "date", "Date de livraison souhaitée"),
    ],
  };
}

function tMedical(): FormTemplate {
  const slug = "intake-medical";
  const treatment = mk(slug, "treatment", "multiple_choice", "Êtes-vous sous traitement ?", {
    options: ["Oui", "Non"],
    required: true,
  });
  return {
    slug,
    name: "Pré-consultation médicale",
    category: "Santé",
    description: "Préparez la consultation en collectant les antécédents en amont.",
    highlights: ["Date de naissance", "Antécédents", "Conditionnel sensible"],
    iconName: "Stethoscope",
    accent: "from-teal-500/20 to-teal-500/0",
    title: "Préparation à votre consultation",
    formDescription:
      "Ces informations sont confidentielles et nous permettent de mieux vous accueillir.",
    fields: [
      mk(slug, "fullname", "short_text", "Nom et prénom", { required: true }),
      mk(slug, "birth", "date", "Date de naissance", { required: true }),
      mk(slug, "reason", "paragraph", "Motif de la consultation", { required: true }),
      mk(slug, "history", "checkboxes", "Antécédents médicaux", {
        options: ["Diabète", "Hypertension", "Asthme", "Allergies"],
        allowOther: true,
        otherLabel: "Autre (préciser)",
      }),
      treatment,
      mk(slug, "treatmentDetails", "paragraph", "Détails du traitement en cours", {
        required: true,
        visibleIf: { fieldId: treatment.id, operator: "equals", value: "Oui" },
      }),
    ],
  };
}

function tBug(): FormTemplate {
  const slug = "bug-report";
  const env = mk(slug, "env", "dropdown", "Environnement", {
    options: ["Web Desktop", "Web Mobile", "iOS", "Android"],
    required: true,
  });
  return {
    slug,
    name: "Signalement de bug",
    category: "Interne",
    description: "Triage rapide pour vos équipes produit et support.",
    highlights: ["Sévérité", "Reproduction", "Conditionnel par plateforme"],
    iconName: "Bug",
    accent: "from-red-500/20 to-red-500/0",
    title: "Signaler un bug",
    formDescription: "Plus vous nous donnez de détails, plus vite nous corrigeons.",
    fields: [
      mk(slug, "severity", "dropdown", "Sévérité", {
        options: ["Faible", "Moyenne", "Élevée", "Critique"],
        required: true,
      }),
      env,
      mk(slug, "version", "short_text", "Version de l'application", {
        visibleIf: { fieldId: env.id, operator: "not_equals", value: "Web Mobile" },
      }),
      mk(slug, "steps", "paragraph", "Étapes de reproduction", { required: true }),
      mk(slug, "frequency", "multiple_choice", "Fréquence", {
        options: ["Une seule fois", "Parfois", "Souvent", "Toujours"],
        required: true,
      }),
      mk(slug, "email", "email", "Email pour le suivi"),
    ],
  };
}

export const FORM_TEMPLATES: FormTemplate[] = [
  tContactPro(),
  tJobApplication(),
  tEvent(),
  tNps(),
  tDemo(),
  tCourse(),
  tFeedback(),
  tOrder(),
  tMedical(),
  tBug(),
];

export function getTemplate(slug: string): FormTemplate | undefined {
  return FORM_TEMPLATES.find((t) => t.slug === slug);
}

export const TEMPLATE_CATEGORIES: TemplateCategory[] = Array.from(
  new Set(FORM_TEMPLATES.map((t) => t.category)),
) as TemplateCategory[];

/** Clone fields with fresh IDs while preserving visibleIf relationships. */
export function cloneTemplateFields(template: FormTemplate): FormField[] {
  const idMap = new Map<string, string>();
  const rnd = () => Math.random().toString(36).slice(2, 8);
  const stamp = () => Date.now().toString(36);

  for (const f of template.fields) {
    idMap.set(f.id, `f_${stamp()}_${rnd()}`);
  }
  return template.fields.map((f) => {
    const next: FormField = { ...f, id: idMap.get(f.id)! };
    if (next.options) next.options = [...next.options];
    if (next.visibleIf) {
      next.visibleIf = {
        ...next.visibleIf,
        fieldId: idMap.get(next.visibleIf.fieldId) ?? next.visibleIf.fieldId,
      };
    }
    return next;
  });
}

export function templateToSchema(template: FormTemplate): FormSchema {
  return {
    fields: cloneTemplateFields(template),
    settings: defaultSettings(),
  };
}
