import type { Metadata } from 'next';
import { LienContact, PageLegale, type SectionLegale } from '@/components/PageLegale';

export const metadata: Metadata = { title: 'Politique de confidentialité', description: 'Comment Tiigla collecte, utilise et protège vos données personnelles et celles de vos clients.' };

const sections: SectionLegale[] = [
  { id: 'qui', titre: 'Qui sommes-nous ?', contenu: <>
    <p>Tiigla est une plateforme en ligne qui aide les couturiers, tailleurs, stylistes et ateliers de couture à gérer leur activité : clients, mesures, tissus et modèles, commandes, délais et paiements.</p>
    <p>Deux situations sont à distinguer :</p>
    <ul>
      <li><strong>Vos données de compte</strong> (vous, utilisateur de Tiigla) : Tiigla est <strong>responsable du traitement</strong>.</li>
      <li><strong>Les données de vos propres clients</strong> que vous enregistrez dans votre atelier : votre atelier est <strong>responsable du traitement</strong> et Tiigla agit comme <strong>sous-traitant</strong>, c’est-à-dire qu’il héberge et traite ces données uniquement pour votre compte et selon vos instructions.</li>
    </ul>
  </> },
  { id: 'donnees', titre: 'Les données que nous traitons', contenu: <>
    <ul>
      <li><strong>Compte et profil :</strong> nom, adresse email, numéro de téléphone (facultatif), mot de passe (conservé uniquement sous forme chiffrée, jamais lisible), photo de profil (facultative).</li>
      <li><strong>Atelier :</strong> nom, ville, téléphone, logo, formule d’abonnement, membres de l’équipe et leurs rôles.</li>
      <li><strong>Données saisies par l’atelier sur ses clients :</strong> nom, prénom, téléphone, adresse ou quartier, observations, liens familiaux entre clients, mesures, photos de tissus et de modèles, commandes, dates, prix, paiements et reçus.</li>
      <li><strong>Données techniques :</strong> journaux de connexion, type d’appareil et de navigateur, adresse IP (pour la sécurité du service), abonnement aux notifications sur votre appareil.</li>
      <li><strong>Messages :</strong> les messages que vous nous envoyez via le formulaire de contact ou la page d’assistance.</li>
    </ul>
  </> },
  { id: 'finalites', titre: 'Pourquoi nous utilisons vos données', contenu: <>
    <ul>
      <li><strong>Fournir le service</strong> (exécution du contrat) : créer votre espace, enregistrer vos clients et commandes, calculer les soldes, générer vos reçus et fiches.</li>
      <li><strong>Assurer la sécurité et prévenir les abus</strong> (intérêt légitime) : détecter les accès suspects, protéger les comptes, garder une trace des actions sensibles.</li>
      <li><strong>Vous envoyer des messages liés au service</strong> : confirmation d’inscription, réinitialisation de mot de passe, invitations d’équipe, rappels de livraison.</li>
      <li><strong>Vous répondre</strong> lorsque vous nous contactez et améliorer la plateforme à partir de vos retours.</li>
      <li><strong>Respecter nos obligations légales</strong> lorsqu’elles s’appliquent.</li>
    </ul>
    <p>Les notifications sur votre appareil ne sont envoyées qu’avec <strong>votre consentement</strong>, que vous pouvez retirer à tout moment dans les réglages.</p>
    <p>Nous ne vendons pas vos données et nous ne les utilisons pas pour de la publicité.</p>
  </> },
  { id: 'photos', titre: 'Photos et fichiers', contenu: <>
    <p>Les photos de tissus et de modèles sont rattachées à une commande et visibles uniquement par les membres autorisés de votre atelier, par des liens temporaires. Les photos de profil et les logos servent à personnaliser votre espace.</p>
    <p>Si vous photographiez des clients ou des personnes, assurez-vous d’avoir leur accord. Vous restez responsable des contenus que vous téléversez.</p>
  </> },
  { id: 'cookies', titre: 'Cookies et stockage local', contenu: <>
    <p>Tiigla utilise uniquement ce qui est <strong>strictement nécessaire</strong> au fonctionnement :</p>
    <ul>
      <li>un cookie de <strong>session de connexion</strong>, pour vous garder connecté en toute sécurité ;</li>
      <li>des préférences stockées sur votre appareil : thème clair ou sombre, annonces fermées, installation de l’application.</li>
    </ul>
    <p>Nous n’utilisons <strong>aucun cookie publicitaire</strong> ni traceur de suivi tiers.</p>
  </> },
  { id: 'destinataires', titre: 'Qui a accès à vos données ?', contenu: <>
    <ul>
      <li><strong>Votre équipe :</strong> les membres de votre atelier, selon le rôle et les droits que vous leur donnez.</li>
      <li><strong>Notre équipe d’administration :</strong> elle ne voit que des informations de gestion (nom de l’atelier, responsable, formule, volumes d’utilisation). Elle n’a <strong>pas d’accès ordinaire</strong> aux clients, mesures, commandes et paiements de votre atelier, et ses actions sensibles sont enregistrées dans un journal.</li>
      <li><strong>Nos prestataires techniques</strong>, qui traitent les données uniquement pour faire fonctionner le service : hébergement de l’application, base de données et stockage de fichiers, envoi d’emails. Ils sont tenus à la confidentialité et à la sécurité.</li>
      <li><strong>Les autorités</strong>, uniquement lorsque la loi l’exige.</li>
    </ul>
  </> },
  { id: 'transferts', titre: 'Où sont hébergées vos données ?', contenu: <>
    <p>La base de données est hébergée en Europe (Irlande). Certains prestataires peuvent traiter des données dans d’autres pays, notamment en Europe et aux États-Unis. Dans ce cas, nous veillons à ce que des garanties contractuelles appropriées protègent vos données.</p>
  </> },
  { id: 'securite', titre: 'Comment protégeons-nous vos données ?', contenu: <>
    <ul>
      <li>Connexions chiffrées (HTTPS) et mots de passe protégés.</li>
      <li><strong>Cloisonnement strict</strong> : chaque atelier ne voit que ses propres données, vérifié au niveau de la base de données.</li>
      <li>Rôles et permissions pour limiter ce que chaque membre peut faire.</li>
      <li>Journal des actions sensibles, sauvegardes régulières, surveillance du service.</li>
    </ul>
    <p>Aucun système n’est infaillible. En cas d’incident de sécurité touchant vos données, nous vous informerons ainsi que les autorités compétentes, comme la loi l’exige.</p>
  </> },
  { id: 'duree', titre: 'Combien de temps gardons-nous vos données ?', contenu: <>
    <ul>
      <li><strong>Compte et données de l’atelier :</strong> tant que votre compte est actif.</li>
      <li><strong>Après la fermeture du compte :</strong> vous pouvez demander l’export de vos données pendant 30 jours ; elles sont ensuite supprimées dans un délai maximal de 90 jours, sauf obligation légale de conservation.</li>
      <li><strong>Compte inactif depuis plus de 24 mois :</strong> nous vous prévenons avant toute suppression.</li>
      <li><strong>Messages de contact :</strong> 3 ans. <strong>Journaux techniques :</strong> 12 mois.</li>
    </ul>
  </> },
  { id: 'droits', titre: 'Vos droits', contenu: <>
    <p>Vous pouvez demander à tout moment l’<strong>accès</strong> à vos données, leur <strong>rectification</strong>, leur <strong>suppression</strong>, la <strong>limitation</strong> ou l’<strong>opposition</strong> à leur traitement, leur <strong>portabilité</strong> (export), et retirer votre <strong>consentement</strong> lorsque le traitement repose sur celui-ci.</p>
    <p>Pour exercer vos droits, écrivez-nous via la page de contact : <LienContact />. Nous répondons dans un délai raisonnable, au plus tard sous 30 jours.</p>
    <p>Si vous êtes <strong>client d’un atelier</strong>, adressez d’abord votre demande à cet atelier, qui est responsable de vos données. Vous pouvez aussi saisir l’autorité de protection des données personnelles de votre pays (au Burkina Faso : la Commission de l’informatique et des libertés, CIL).</p>
  </> },
  { id: 'mineurs', titre: 'Enfants et mineurs', contenu: <>
    <p>Tiigla s’adresse à des professionnels adultes. Les ateliers peuvent enregistrer les mesures d’enfants pour confectionner des vêtements : l’atelier doit alors s’assurer de l’accord du parent ou du tuteur. Nous ne collectons pas de données directement auprès d’enfants.</p>
  </> },
  { id: 'modifications', titre: 'Modifications de cette politique', contenu: <>
    <p>Nous pouvons mettre à jour cette politique pour refléter l’évolution du service ou de la loi. En cas de changement important, nous vous en informerons dans l’application. La date de dernière mise à jour figure en haut de cette page.</p>
  </> },
  { id: 'contact', titre: 'Nous contacter', contenu: <>
    <p>Pour toute question sur vos données ou cette politique : <LienContact />.</p>
  </> },
];

export default function Page() {
  return <PageLegale titre="Politique de confidentialité" intro="Vos données et celles de vos clients sont précieuses. Voici, simplement, ce que nous en faisons, ce que nous ne faisons pas, et comment vous gardez la main." misAJour="17 décembre 2026" sections={sections} />;
}
