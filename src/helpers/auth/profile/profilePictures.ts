import { User } from "../../../types/auth/User";

export const availableUserProfilePictures = [
  {
    id: 'm104',
    name: 'Sombrero',
    source: require('../../../../assets/images/profile_pictures/m104.jpg'),
  },
  {
    id: 'm51',
    name: 'Whirlpool',
    source: require('../../../../assets/images/profile_pictures/m51.jpg'),
  },
  {
    id: 'm42',
    name: 'Orion Nebula',
    source: require('../../../../assets/images/profile_pictures/m42.jpg'),
  },
  {
    id: 'astronaut',
    name: 'Astronaut',
    source: require('../../../../assets/images/profile_pictures/astronaut.jpg'),
  },
  {
    id: 'milkyway',
    name: 'Milky Way',
    source: require('../../../../assets/images/profile_pictures/milkyway.jpg'),
  },
  {
    id: 'saturn',
    name: 'Saturn',
    source: require('../../../../assets/images/profile_pictures/saturn.jpg'),
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    source: require('../../../../assets/images/profile_pictures/jupiter.jpg'),
  },
  {
    id: 'earth',
    name: 'Earth',
    source: require('../../../../assets/images/profile_pictures/earth.jpg'),
  },
  {
    id: 'moon',
    name: 'Moon',
    source: require('../../../../assets/images/profile_pictures/moon.jpg'),
  },
  {
    id: 'mars',
    name: 'Mars',
    source: require('../../../../assets/images/profile_pictures/mars.jpg'),
  },
  {
    id: "iss",
    name: "ISS",
    source: require('../../../../assets/images/profile_pictures/iss.jpg'),
  },
  {
    id: 'm13',
    name: 'M13',
    source: require('../../../../assets/images/profile_pictures/m13.jpg'),  
  },
  {
    id: 'aurora',
    name: 'Aurora',
    source: require('../../../../assets/images/profile_pictures/aurora.jpg'),
  },
  {
    id: 'sun',
    name: 'Sun',
    source: require('../../../../assets/images/profile_pictures/sun.jpg'),
  },
  {
    id: 'ariane_6',
    name: 'Ariane 6',
    source: require('../../../../assets/images/profile_pictures/ariane_6.jpg'),
  },
  {
    id: 'm57',
    name: 'Ring Nebula',
    source: require('../../../../assets/images/profile_pictures/m57.jpeg'),
  }
]

export const getUserProfilePicture = (authUser: User) => {
  // Pas de profilePicture choisie (ou id inconnu, ex: supprimée depuis availableUserProfilePictures) :
  // repli sur le placeholder par défaut, jamais `undefined` (source d'<Image> invalide).
  const picture = authUser?.profile?.profilePicture
    ? availableUserProfilePictures.find((picture) => picture.id === authUser.profile?.profilePicture)
    : undefined;

  return picture?.source ?? require('../../../../assets/images/placeholders/no-picture.png');
}