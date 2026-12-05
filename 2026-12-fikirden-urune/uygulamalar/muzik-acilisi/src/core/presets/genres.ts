import type { SongState } from '../song';
import { breakbeatSong, dnbSong, dubstepSong, ukGarageSong } from './breaks';
import { ambientSong, hipHopSong, lofiSong, synthwaveSong } from './chill';
import { anatolianSong, maksumSong, orientalHouseSong, orientalSong, romanSong } from './eastern';
import { houseSong } from './house';
import { afroHouseSong, deepHouseSong, nuDiscoSong, progHouseSong, techHouseSong } from './houseFamily';
import { electroSong, hardstyleSong, minimalSong, psytranceSong } from './technoFamily';
import { technoSong } from './techno';
import { tranceSong } from './trance';

export type GenreFamily = 'house' | 'techno' | 'breaks' | 'chill' | 'east';

export const FAMILIES: Array<{ id: GenreFamily; name: string }> = [
  { id: 'house', name: 'House' },
  { id: 'techno', name: 'Techno / Trance' },
  { id: 'breaks', name: 'Kırık ritim' },
  { id: 'chill', name: 'Yavaş / chill' },
  { id: 'east', name: 'Doğu' },
];

export interface Genre {
  id: string;
  name: string;
  family: GenreFamily;
  /** Komutlarda türü seçen adlar; boşluklu olanlar ("deep house") ayrıştırıcıda tek sözcüğe birleştirilir */
  aliases: string[];
  song: SongState;
}

export const GENRES: Genre[] = [
  { id: 'house', name: 'House', family: 'house', aliases: ['house', 'haus'], song: houseSong },
  { id: 'deephouse', name: 'Deep House', family: 'house', aliases: ['deep house', 'deephouse', 'deep'], song: deepHouseSong },
  { id: 'techhouse', name: 'Tech House', family: 'house', aliases: ['tech house', 'techhouse', 'tek house'], song: techHouseSong },
  { id: 'proghouse', name: 'Progressive House', family: 'house', aliases: ['progressive house', 'progressive', 'proghouse', 'prog house'], song: progHouseSong },
  { id: 'afrohouse', name: 'Afro House', family: 'house', aliases: ['afro house', 'afrohouse', 'afro'], song: afroHouseSong },
  { id: 'nudisco', name: 'Nu-Disco', family: 'house', aliases: ['nu disco', 'nu-disco', 'nudisco', 'disco', 'disko'], song: nuDiscoSong },

  { id: 'techno', name: 'Techno', family: 'techno', aliases: ['techno', 'tekno'], song: technoSong },
  { id: 'minimal', name: 'Minimal', family: 'techno', aliases: ['minimal'], song: minimalSong },
  { id: 'trance', name: 'Trance', family: 'techno', aliases: ['trance', 'trans'], song: tranceSong },
  { id: 'psytrance', name: 'Psytrance', family: 'techno', aliases: ['psytrance', 'psy trance', 'psy', 'goa'], song: psytranceSong },
  { id: 'hardstyle', name: 'Hardstyle', family: 'techno', aliases: ['hardstyle', 'hard style'], song: hardstyleSong },
  { id: 'electro', name: 'Electro', family: 'techno', aliases: ['electro', 'elektro'], song: electroSong },

  { id: 'dnb', name: 'Drum & Bass', family: 'breaks', aliases: ['drum and bass', 'drum n bass', 'drum & bass', 'drumandbass', 'dnb', 'jungle'], song: dnbSong },
  { id: 'dubstep', name: 'Dubstep', family: 'breaks', aliases: ['dubstep'], song: dubstepSong },
  { id: 'breakbeat', name: 'Breakbeat', family: 'breaks', aliases: ['breakbeat', 'breaks'], song: breakbeatSong },
  { id: 'ukgarage', name: 'UK Garage', family: 'breaks', aliases: ['uk garage', 'ukgarage', 'garage', '2step', '2-step'], song: ukGarageSong },

  { id: 'synthwave', name: 'Synthwave', family: 'chill', aliases: ['synthwave', 'retrowave'], song: synthwaveSong },
  { id: 'hiphop', name: 'Hip-hop', family: 'chill', aliases: ['hip hop', 'hip-hop', 'hiphop', 'boombap'], song: hipHopSong },
  { id: 'lofi', name: 'Lo-fi', family: 'chill', aliases: ['lo fi', 'lo-fi', 'lofi'], song: lofiSong },
  { id: 'ambient', name: 'Ambient', family: 'chill', aliases: ['ambient', 'ambiyans'], song: ambientSong },

  { id: 'oryantalhouse', name: 'Oryantal House', family: 'east', aliases: ['oryantal house', 'oriental house', 'oryantalhouse'], song: orientalHouseSong },
  { id: 'oryantal', name: 'Oryantal (Çiftetelli)', family: 'east', aliases: ['oryantal', 'oriental', 'çiftetelli', 'göbek'], song: orientalSong },
  { id: 'romanhavasi', name: 'Roman Havası', family: 'east', aliases: ['roman havası', 'roman havasi', 'roman', '9/8', 'dokuz sekizlik'], song: romanSong },
  { id: 'anadolupsych', name: 'Anadolu Psych', family: 'east', aliases: ['anadolu psych', 'anadolu rock', 'anadolu', 'psych'], song: anatolianSong },
  { id: 'maksum', name: 'Arap Maksum', family: 'east', aliases: ['arap maksum', 'maksum', 'arap'], song: maksumSong },
];

export const genreById = (id: string) => GENRES.find((g) => g.id === id);
