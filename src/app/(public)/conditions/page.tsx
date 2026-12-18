import type { Metadata } from 'next';
import { LienContact, PageLegale, type SectionLegale } from '@/components/PageLegale';

export const metadata: Metadata = { title: 'Conditions d’utilisation', description: 'Les règles d’utilisation de la plateforme Tiigla.' };

const sections: SectionLegale[] = [
  { id: 'objet', titre: 'Objet et acceptation', contenu: <>
    <p>Les présentes conditions encadrent l’utilisation de Tiigla, plateforme en ligne de gestion pour les ateliers de couture, accessible depuis un téléphone, une tablette ou un ordinateur. En créant un compte ou en utilisant le service, vous acceptez ces conditions ainsi que notre <a href="/confidentialite">politique de confidentialité</a>.</p>
  </> },
  { id: 'service', titre: 'Le service', contenu: <>
    <p>Tiigla permet notamment d’enregistrer des clients et leurs proches, des mesures, des photos de tissus et de modèles, des commandes avec leurs statuts et leurs délais, des paiements et des reçus, d’organiser un calendrier et de recevoir des rappels. Le service évolue : des fonctionnalités peuvent être ajoutées, modifiées ou retirées.</p>
  </> },
  { id: 'compte', titre: 'Votre compte', contenu: <>
    <ul>
      <li>Vous devez être un adulte et fournir des informations exactes.</li>
      <li>Vous êtes responsable de la confidentialité de votre mot de passe et de l’activité réalisée depuis votre compte. Prévenez-nous rapidement en cas d’usage suspect.</li>
      <li>Le <strong>responsable de l’atelier</strong> décide qui rejoint son équipe et avec quels droits. Il est responsable des personnes qu’il invite.</li>
    </ul>
  </> },
  { id: 'formules', titre: 'Formules, essai et paiement', contenu: <>
    <ul>
      <li>Une <strong>période d’essai</strong> peut être offerte à l’ouverture d’un atelier. Sa durée est indiquée dans l’application.</li>
      <li>Les <strong>formules</strong> (Découverte, Professionnelle, Atelier), leurs limites et leurs tarifs sont présentés dans la page « Abonnement ». Nous pouvons les faire évoluer en vous prévenant.</li>
      <li>À l’<strong>expiration</strong> d’un abonnement, l’atelier repasse en formule Découverte : <strong>vos données sont conservées</strong>, mais les limites de cette formule s’appliquent aux nouveaux ajouts et certaines fonctions (calendrier, paiements, notifications) sont suspendues jusqu’au renouvellement.</li>
      <li>Les modalités de paiement en ligne seront précisées lors de leur ouverture.</li>
    </ul>
  </> },
  { id: 'donnees', titre: 'Vos données et vos clients', contenu: <>
    <p>Les données de votre atelier vous appartiennent. Vous nous autorisez uniquement à les héberger et à les traiter pour faire fonctionner le service.</p>
    <p>Vous êtes responsable de la <strong>licéité</strong> des données que vous enregistrez sur vos clients : informez-les et recueillez leur accord lorsque c’est nécessaire (par exemple pour leurs photos ou pour les mesures d’un enfant). Vous pouvez demander l’export de vos données à tout moment.</p>
  </> },
  { id: 'usage', titre: 'Utilisation acceptable', contenu: <>
    <p>Il est interdit de :</p>
    <ul>
      <li>utiliser Tiigla pour une activité illégale ou pour porter atteinte aux droits d’autrui ;</li>
      <li>téléverser des contenus illicites, offensants ou que vous n’avez pas le droit de diffuser ;</li>
      <li>tenter d’accéder aux données d’un autre atelier, de contourner la sécurité ou de perturber le service ;</li>
      <li>usurper l’identité d’une personne, ou revendre l’accès au service sans notre accord.</li>
    </ul>
  </> },
  { id: 'disponibilite', titre: 'Disponibilité et sauvegardes', contenu: <>
    <p>Nous faisons au mieux pour que le service soit disponible en continu, mais ne pouvons garantir l’absence d’interruption (maintenance, incident, panne de réseau ou d’un prestataire). Les maintenances prévues sont annoncées dans l’application. Nous effectuons des sauvegardes ; nous vous conseillons néanmoins d’exporter régulièrement les informations importantes.</p>
  </> },
  { id: 'suspension', titre: 'Suspension et fermeture', contenu: <>
    <ul>
      <li><strong>Vous</strong> pouvez cesser d’utiliser Tiigla et demander la fermeture de votre compte à tout moment.</li>
      <li><strong>Nous</strong> pouvons suspendre un compte en cas de manquement à ces conditions, d’usage abusif ou de risque pour la sécurité, en indiquant le motif lorsque c’est possible. Les données ne sont pas supprimées pendant une suspension.</li>
      <li>Après fermeture, vos données sont exportables puis supprimées selon les délais de la politique de confidentialité.</li>
    </ul>
  </> },
  { id: 'propriete', titre: 'Propriété intellectuelle', contenu: <>
    <p>Le nom Tiigla, le logo, le design et le logiciel sont protégés. L’abonnement vous donne un droit d’usage personnel, non exclusif et non transférable du service, pendant sa durée. Vous gardez tous vos droits sur vos contenus.</p>
  </> },
  { id: 'responsabilite', titre: 'Responsabilité', contenu: <>
    <p>Tiigla est un <strong>outil de gestion</strong>. Les relations entre un atelier et ses clients (prix, qualité des vêtements, délais, paiements) relèvent de l’atelier : Tiigla n’est pas partie à ces relations et n’encaisse pas les paiements des clients de l’atelier.</p>
    <p>Dans les limites permises par la loi, Tiigla n’est pas responsable des pertes indirectes, des erreurs de saisie, d’un usage non conforme, d’une indisponibilité de réseau ou d’un cas de force majeure. Rien dans ces conditions n’exclut une responsabilité qui ne peut l’être légalement.</p>
  </> },
  { id: 'donnees-perso', titre: 'Données personnelles', contenu: <>
    <p>Le traitement des données personnelles est décrit dans la <a href="/confidentialite">politique de confidentialité</a>, qui fait partie de ces conditions.</p>
  </> },
  { id: 'evolution', titre: 'Évolution des conditions', contenu: <>
    <p>Nous pouvons modifier ces conditions. Les changements importants vous sont annoncés dans l’application avant leur entrée en vigueur. Continuer à utiliser le service après cette date vaut acceptation.</p>
  </> },
  { id: 'droit', titre: 'Droit applicable et litiges', contenu: <>
    <p>Ces conditions sont régies par le droit burkinabè. En cas de désaccord, nous cherchons d’abord une solution amiable. À défaut, les juridictions compétentes de Ouagadougou sont seules compétentes, sous réserve des règles impératives applicables aux consommateurs.</p>
  </> },
  { id: 'contact', titre: 'Nous contacter', contenu: <>
    <p>Pour toute question sur ces conditions : <LienContact />.</p>
  </> },
];

export default function Page() {
  return <PageLegale titre="Conditions d’utilisation" intro="Des règles claires pour utiliser Tiigla sereinement : ce que vous pouvez attendre de nous, et ce que nous attendons de vous." misAJour="17 décembre 2026" sections={sections} />;
}
