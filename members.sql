-- --------------------------------------------------------
-- Servidor:                     localhost
-- Versão do servidor:           11.7.2-MariaDB - mariadb.org binary distribution
-- OS do Servidor:               Win64
-- HeidiSQL Versão:              12.10.0.7000
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Copiando estrutura do banco de dados para eoscria
CREATE DATABASE IF NOT EXISTS `eoscria` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;
USE `eoscria`;

-- Copiando estrutura para tabela eoscria.members
CREATE TABLE IF NOT EXISTS `members` (
  `id` varchar(255) NOT NULL,
  `username` varchar(255) NOT NULL,
  `joined_at` timestamp NULL DEFAULT current_timestamp(),
  `avatar_url` text DEFAULT NULL,
  `welcomeSent` tinyint(1) DEFAULT 0,
  `dmSent` tinyint(1) DEFAULT 0,
  `last_updated` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Copiando dados para a tabela eoscria.members: ~84 rows (aproximadamente)
INSERT INTO `members` (`id`, `username`, `joined_at`, `avatar_url`, `welcomeSent`, `dmSent`, `last_updated`) VALUES
	('1003157446010871869', 'joaopedrooooass', '2025-04-06 22:47:50', 'https://cdn.discordapp.com/avatars/1003157446010871869/8ea0eb5848445eee6d26173f9e83dca8.webp', 1, 1, '2025-05-07 01:15:11'),
	('1025847779043582042', 'jefimjc', '2025-04-07 19:00:31', 'https://cdn.discordapp.com/avatars/1025847779043582042/c61f7ed7e0efa60694c685172b826a44.webp', 1, 1, '2025-05-07 01:15:11'),
	('1025887022520483998', 'gk016.', '2025-04-09 17:32:02', 'https://cdn.discordapp.com/avatars/1025887022520483998/4369127ac8c7e5cdc4fb5cab81b5f087.webp', 1, 1, '2025-05-07 01:15:11'),
	('1048024245424377876', 'macaca_com_aids', '2025-04-27 07:54:12', 'https://cdn.discordapp.com/avatars/1048024245424377876/c4282ef84c7b22fa0e78f8c909d5a059.webp', 1, 1, '2025-05-07 01:15:11'),
	('1053391568360448070', 'zkg9650', '2025-04-06 16:32:46', 'https://cdn.discordapp.com/avatars/1053391568360448070/5f0808a00876b6a1bd3d3111a6520032.webp', 1, 1, '2025-05-07 01:15:11'),
	('1059606243485945856', 'iam.julie', '2025-04-07 19:01:13', 'https://cdn.discordapp.com/avatars/1059606243485945856/98a7028176a8251ed28b95c55b22d608.webp', 1, 1, '2025-05-07 01:15:11'),
	('1071175240278888599', 'zezofk', '2025-04-06 21:03:10', 'https://cdn.discordapp.com/avatars/1071175240278888599/89bffb47b60a42005091c730becd5b46.webp', 1, 1, '2025-05-07 01:15:11'),
	('1084185389721464832', 'lu064', '2025-04-10 14:58:48', 'https://cdn.discordapp.com/avatars/1084185389721464832/b0271f2852b79611b0d44681ea2475d8.webp', 1, 1, '2025-05-07 01:15:11'),
	('1085380675810643978', 'gr3goorio', '2025-04-07 19:00:43', 'https://cdn.discordapp.com/avatars/1085380675810643978/a_691b56d7b8886568ce806f0ff99edaf6.gif', 1, 1, '2025-05-07 01:15:11'),
	('1091871916672950272', 'cibele21', '2025-04-07 19:01:03', 'https://cdn.discordapp.com/avatars/1091871916672950272/e86bc0201f02363749f03100f53a01e4.webp', 1, 1, '2025-05-07 01:15:11'),
	('1121981748662763521', 'jeanzzin7614', '2025-04-17 01:12:06', 'https://cdn.discordapp.com/avatars/1121981748662763521/c82b3fa769ed6e6ffdea579381ed5f5c.webp', 1, 1, '2025-05-07 01:15:11'),
	('1150146521313054720', 'vulgo_lc244', '2025-04-13 19:49:46', 'https://cdn.discordapp.com/avatars/1150146521313054720/81ba8b035894f8ef28aac025fa6f37f2.webp', 1, 1, '2025-05-07 01:15:11'),
	('1180762322571120741', 'pedrin447666', '2025-05-05 01:27:21', 'https://cdn.discordapp.com/avatars/1180762322571120741/09e65cf8ce14179b05e88998e996ab58.webp', 1, 1, '2025-05-07 01:15:11'),
	('1187243815988363285', 'jones_38009', '2025-04-09 15:11:08', 'https://cdn.discordapp.com/avatars/1187243815988363285/c03bad0ed784e36ff2c153b80d0e07c7.webp', 1, 1, '2025-05-07 01:15:11'),
	('1195468123688669214', 'theus70319', '2025-04-10 03:13:10', 'https://cdn.discordapp.com/avatars/1195468123688669214/a_981664f6d766ed95e8fd5f985716d6c4.gif', 1, 1, '2025-05-07 01:15:11'),
	('1200619030940229635', 'jaozada.sheik7', '2025-04-07 19:01:10', 'https://cdn.discordapp.com/avatars/1200619030940229635/a_aca3647253c94a3a7970a9603ea37d61.gif', 1, 1, '2025-05-07 01:15:11'),
	('1214677257482936352', 'rb_demetrio', '2025-04-14 19:49:30', 'https://cdn.discordapp.com/avatars/1214677257482936352/638850323a2d88bb376bcced3978f543.webp', 1, 0, '2025-05-07 01:15:11'),
	('1220937199852191744', 'devidqueiroz', '2025-04-07 19:00:49', 'https://cdn.discordapp.com/avatars/1220937199852191744/4c8025d8fbba5286a0d224b477188232.webp', 1, 1, '2025-05-07 01:15:11'),
	('1242194894911574077', '2k.__', '2025-04-07 19:00:13', 'https://cdn.discordapp.com/avatars/1242194894911574077/95e65a7ae977071ff7890abe0a23b906.webp', 1, 1, '2025-05-07 01:15:11'),
	('1243952937034711082', 'rikczim', '2025-04-07 19:00:55', 'https://cdn.discordapp.com/avatars/1243952937034711082/9f791effa57e6d49cc0c252bb7f09a34.webp', 1, 1, '2025-05-07 01:15:11'),
	('1249392522845749443', 'nathanael02405', '2025-04-23 01:25:32', 'https://cdn.discordapp.com/embed/avatars/3.png', 1, 1, '2025-05-07 01:15:11'),
	('1266871041649803375', 'zeus1010k', '2025-04-06 05:29:10', 'https://cdn.discordapp.com/avatars/1266871041649803375/8dd7b07f34355c9419eeaedc7442c6a6.webp', 1, 1, '2025-05-07 01:15:11'),
	('1275479194570194957', 'eomenordavi', '2025-04-24 05:14:27', 'https://cdn.discordapp.com/avatars/1275479194570194957/d7f911f6f08d4c5ed42987593ae16277.webp', 1, 1, '2025-05-07 01:15:11'),
	('1279738980140711957', 'joao032901', '2025-04-07 19:00:20', 'https://cdn.discordapp.com/avatars/1279738980140711957/a_4175bb216c1e7481049db688673dde14.gif', 1, 1, '2025-05-07 01:15:11'),
	('1285306072956928033', 'cowboyonli', '2025-04-09 02:26:46', 'https://cdn.discordapp.com/avatars/1285306072956928033/a_63f8dac2df50070939c419f51b5ca033.gif', 1, 1, '2025-05-07 01:15:11'),
	('1288262367439749172', 'rdzimx5', '2025-04-07 19:00:18', 'https://cdn.discordapp.com/avatars/1288262367439749172/638c5cec1de33e7a9ffd18fa037deeb2.webp', 1, 1, '2025-05-07 01:15:11'),
	('1295883181563707495', 'pj_cnlh', '2025-04-07 19:01:01', 'https://cdn.discordapp.com/avatars/1295883181563707495/3dc665dc15b4152db95c81f2771541cb.webp', 1, 1, '2025-05-07 01:15:11'),
	('1295902046775414815', 'thugggggy', '2025-04-07 19:00:40', 'https://cdn.discordapp.com/avatars/1295902046775414815/f68a0b8d03f00138fb34b51173f25d93.webp', 1, 1, '2025-05-07 01:15:11'),
	('1300731231767367682', 'shynob_15', '2025-04-07 19:00:58', 'https://cdn.discordapp.com/avatars/1300731231767367682/f52db1bc462f138a9ffc72096a7008b9.webp', 1, 1, '2025-05-07 01:15:11'),
	('1301316232389066783', 'maffer_1904', '2025-04-07 19:00:53', 'https://cdn.discordapp.com/avatars/1301316232389066783/5fe85f9f48bfb7cc2a02a21e3a918e96.webp', 1, 1, '2025-05-07 01:15:11'),
	('1305450553664475186', '069looo', '2025-04-07 19:00:37', 'https://cdn.discordapp.com/avatars/1305450553664475186/d00fa16671a998664f1490fa9d315bf2.webp', 1, 1, '2025-05-07 01:15:11'),
	('1306322675068698705', 'redd_hakon', '2025-04-07 19:01:15', 'https://cdn.discordapp.com/avatars/1306322675068698705/055860819f7dd9e507b7f089aa554a0e.webp', 1, 1, '2025-05-07 01:15:11'),
	('1309979428071407637', 'ivy7', '2025-04-06 18:46:12', 'https://cdn.discordapp.com/avatars/1309979428071407637/a_27df0c3d105f0a5e010b5166332390cb.gif', 1, 1, '2025-05-07 01:15:11'),
	('1320950092290588812', 'hendreo7l', '2025-04-10 00:46:53', 'https://cdn.discordapp.com/embed/avatars/0.png', 1, 1, '2025-05-07 01:15:11'),
	('1324427978607825059', 'biguizinhog10', '2025-04-07 19:00:47', 'https://cdn.discordapp.com/avatars/1324427978607825059/9dda40ef21ed6ce2de29bf01c2d8c035.webp', 1, 1, '2025-05-07 01:15:11'),
	('1334871377924329472', 'thaislorrayne_', '2025-04-07 19:00:23', 'https://cdn.discordapp.com/avatars/1334871377924329472/2b0ab51bdd25106f6958b3c3a947828c.webp', 1, 1, '2025-05-07 01:15:11'),
	('1336908368165470219', 'vitoriaaah1', '2025-04-07 19:00:25', 'https://cdn.discordapp.com/avatars/1336908368165470219/521dc1f569b0411a56b585bd57952cdf.webp', 1, 1, '2025-05-07 01:15:11'),
	('1338631550350393416', 'jeonsjinsoul', '2025-04-24 05:37:08', 'https://cdn.discordapp.com/avatars/1338631550350393416/cc6892bd6a44e9e01e2fe5d63fa51867.webp', 1, 1, '2025-05-07 01:15:11'),
	('1342524835930050562', 'principe.progamations', '2025-04-15 23:14:37', 'https://cdn.discordapp.com/avatars/1342524835930050562/dcc0e8c1bae36903e9ef3bfb7dcea616.webp', 1, 1, '2025-05-07 01:15:11'),
	('1343675837563801681', 'E os Cria Roleplay', '2025-04-07 19:00:57', 'https://cdn.discordapp.com/avatars/1343675837563801681/a_7e6603478a2076676ddaf771f9fab664.gif', 1, 0, '2025-05-07 01:15:11'),
	('1348791542634119319', 'Tokyo Vendas', '2025-04-07 19:00:56', 'https://cdn.discordapp.com/avatars/1348791542634119319/33af5d59847c7148d695b731660dd236.webp', 1, 0, '2025-05-07 01:15:11'),
	('1354185914368393216', 'Tokyo Orgs', '2025-04-07 19:00:10', 'https://cdn.discordapp.com/avatars/1354185914368393216/44b1fee082d8b0752dd2993bc0452234.webp', 1, 0, '2025-05-07 01:15:11'),
	('1355294612461191299', 'Tokyo Tickets', '2025-04-07 19:00:27', 'https://cdn.discordapp.com/avatars/1355294612461191299/a9b4628313b925b90b179ea31573cf3f.webp', 1, 0, '2025-05-07 01:15:11'),
	('1355732874342436864', 'Tokyo Ponto', '2025-04-07 19:00:56', 'https://cdn.discordapp.com/avatars/1355732874342436864/ccd05d1010257603838554474b6f3847.webp', 1, 0, '2025-05-07 01:15:11'),
	('1357550513335570684', 'Tokyo Recepção', '2025-04-07 19:00:26', 'https://cdn.discordapp.com/avatars/1357550513335570684/44668980183d3c4afba155b0aace0efb.webp', 1, 0, '2025-05-07 01:15:11'),
	('1358259817441132679', 'luisazxc', '2025-04-06 22:58:02', 'https://cdn.discordapp.com/avatars/1358259817441132679/4a647f289512e889c5ac67a70711397f.webp', 1, 1, '2025-05-07 01:15:11'),
	('1361354151547895949', 'Tokyo Staff', '2025-04-14 18:01:13', 'https://cdn.discordapp.com/avatars/1361354151547895949/9814bad8b4e3255dd08afae8c1d06d66.webp', 1, 0, '2025-05-07 01:15:11'),
	('1365068451743531138', 'E os Cria System', '2025-04-24 23:55:32', 'https://cdn.discordapp.com/embed/avatars/2.png', 1, 0, '2025-05-07 01:15:11'),
	('1366319140930846771', 'Tokyo I.A', '2025-04-28 10:45:08', 'https://cdn.discordapp.com/embed/avatars/3.png', 1, 0, '2025-05-07 01:15:11'),
	('264461184575471616', 'alezinho2810', '2025-04-07 19:00:10', 'https://cdn.discordapp.com/avatars/264461184575471616/77048dbf556d05be7d9d11dd7152b965.webp', 1, 1, '2025-05-07 01:15:11'),
	('325376984102207488', 'pedrocoldz', '2025-05-05 01:27:13', 'https://cdn.discordapp.com/avatars/325376984102207488/3d0ab454bf5de0eed5b1502ccb11a1ce.webp', 1, 1, '2025-05-07 01:15:11'),
	('411916947773587456', 'Jockie Music', '2025-04-07 19:00:26', 'https://cdn.discordapp.com/avatars/411916947773587456/082499e32ffd0549455ef9786fe6ed03.webp', 1, 0, '2025-05-07 01:15:11'),
	('430162432946733100', 'covim_', '2025-04-07 19:00:38', 'https://cdn.discordapp.com/avatars/430162432946733100/188500d5fba5dd722655238a2f0bb3d1.webp', 1, 1, '2025-05-07 01:15:11'),
	('478218884797956096', 'iguinh01', '2025-04-07 19:00:17', 'https://cdn.discordapp.com/avatars/478218884797956096/d18c695d4bab199f45fdfd35538d8e05.webp', 1, 1, '2025-05-07 01:15:11'),
	('532373017528107008', 'loki7548', '2025-04-27 07:54:16', 'https://cdn.discordapp.com/avatars/532373017528107008/28f117fab0e3295e2b40f29505f32d7e.webp', 1, 1, '2025-05-07 01:15:11'),
	('549283572884832277', 'lucazz._', '2025-04-27 15:40:13', 'https://cdn.discordapp.com/avatars/549283572884832277/9e8bfb6b7d9bb38382a6391622f1be57.webp', 1, 1, '2025-05-07 01:15:11'),
	('563067226190512128', 'mdt_murilo', '2025-04-07 19:00:45', 'https://cdn.discordapp.com/avatars/563067226190512128/ff9c5a5377a9b1b94051b699fc982289.webp', 1, 1, '2025-05-07 01:15:11'),
	('570976523285168131', 'moreno_smith', '2025-04-07 19:01:07', 'https://cdn.discordapp.com/avatars/570976523285168131/dc20ac27048b92218e6ed9c5d7a766b7.webp', 1, 0, '2025-05-07 01:15:11'),
	('584171477717221399', 'ruivo_cartel', '2025-04-08 23:14:03', 'https://cdn.discordapp.com/avatars/584171477717221399/78c4b1fd14e4d9e80c5af861e568a5a1.webp', 1, 1, '2025-05-07 01:15:11'),
	('603343837204709379', 'bantv', '2025-04-10 00:24:10', 'https://cdn.discordapp.com/avatars/603343837204709379/7f9e8beef0384e4e00f43740495bb6cf.webp', 1, 1, '2025-05-07 01:15:11'),
	('617635600656236556', 'kaik0267', '2025-04-07 19:00:35', 'https://cdn.discordapp.com/avatars/617635600656236556/663f43c16149b3352e1001dcd6c107c6.webp', 1, 1, '2025-05-07 01:15:11'),
	('633819433760194570', 'prado1301', '2025-04-09 19:57:10', 'https://cdn.discordapp.com/avatars/633819433760194570/2d1f6bf13017ac4c2a14a54acf79313e.webp', 1, 1, '2025-05-07 01:15:11'),
	('640599944289452064', 'k_of739', '2025-04-27 06:03:52', 'https://cdn.discordapp.com/avatars/640599944289452064/a_d63bf0e04cad585816271a4e04e40803.gif', 1, 1, '2025-05-07 01:15:11'),
	('668548823752114176', 'alone747', '2025-04-07 19:01:06', 'https://cdn.discordapp.com/avatars/668548823752114176/7a39928788f5ee51dd60b53a8f04ed4a.webp', 1, 1, '2025-05-07 01:15:11'),
	('671581825646460958', 'filipe_araujo', '2025-04-07 19:00:22', 'https://cdn.discordapp.com/avatars/671581825646460958/a_a28d3b27f56231d40246a4e7a8eec2d4.gif', 1, 1, '2025-05-07 01:15:11'),
	('671857605265719306', 'akane.bellini', '2025-04-09 17:18:52', 'https://cdn.discordapp.com/avatars/671857605265719306/f177076979420ce12aca68da89069098.webp', 1, 1, '2025-05-07 01:15:11'),
	('695076057270845531', 'bkinho_dellas', '2025-04-24 00:48:53', 'https://cdn.discordapp.com/avatars/695076057270845531/7f025bf6b970ff58796df027d39499d3.webp', 1, 0, '2025-05-07 01:15:11'),
	('695664615534755850', 'Tebex', '2025-04-07 19:00:19', 'https://cdn.discordapp.com/avatars/695664615534755850/48e7c2c12aa45e1185fc547dfc99f9c6.webp', 1, 0, '2025-05-07 01:15:11'),
	('706613075201228851', 'dsw3b_', '2025-04-25 00:41:21', 'https://cdn.discordapp.com/avatars/706613075201228851/2c2b2a2d1923c7908c97f5de54f0dcf6.webp', 1, 1, '2025-05-07 01:15:11'),
	('725756590766030949', 'filipe_xtz', '2025-04-07 19:00:51', 'https://cdn.discordapp.com/embed/avatars/2.png', 1, 1, '2025-05-07 01:15:11'),
	('774073443569106984', 'leo_zera_07', '2025-04-26 05:43:10', 'https://cdn.discordapp.com/avatars/774073443569106984/a_ffbaa9521176ef5b6e99d48a6816bd86.gif', 1, 1, '2025-05-07 01:15:11'),
	('779089081120194570', '777black.', '2025-04-07 19:51:26', 'https://cdn.discordapp.com/avatars/779089081120194570/9fa8ff8a3f80bcf9658721bdd32246db.webp', 1, 1, '2025-05-07 01:15:11'),
	('815391237040898068', 'samueljunioo_', '2025-04-07 04:12:37', 'https://cdn.discordapp.com/avatars/815391237040898068/df1c5c45954761934c3004dad89823c6.webp', 1, 1, '2025-05-07 01:15:11'),
	('816751419818115082', 'pacto0799', '2025-04-04 23:20:19', 'https://cdn.discordapp.com/avatars/816751419818115082/c0d69ab1b4f11e78a15afaf722803b11.webp', 1, 1, '2025-05-07 01:15:11'),
	('831751860867956796', 'guh_064', '2025-05-05 00:05:26', 'https://cdn.discordapp.com/avatars/831751860867956796/5c64da83f09a6b7df1452f131d25bd1c.webp', 1, 1, '2025-05-07 01:15:11'),
	('851264127401721896', 'pedrinx31', '2025-04-25 22:47:21', 'https://cdn.discordapp.com/avatars/851264127401721896/83a0e60b226e2e0d8abca603359bc0cb.webp', 1, 1, '2025-05-07 01:15:11'),
	('874512122921500742', 'jotak1ng.', '2025-05-10 18:57:30', 'https://cdn.discordapp.com/avatars/874512122921500742/a0a88d446b1d33e265b58a2ef2c7b3a1.webp', 1, 1, '2025-05-10 15:57:36'),
	('879855881196544110', 'lorranysilva12', '2025-04-10 14:30:35', 'https://cdn.discordapp.com/avatars/879855881196544110/2aa3b92d4a28a9a2773691cd861fd131.webp', 1, 1, '2025-05-07 01:15:11'),
	('898353482032091136', 'a_gon_', '2025-04-07 14:01:26', 'https://cdn.discordapp.com/avatars/898353482032091136/177f98a127271997509b5ba154c3b0f4.webp', 1, 1, '2025-05-07 01:15:11'),
	('914222731497730059', '.daleqzzzportuga', '2025-04-07 19:00:29', 'https://cdn.discordapp.com/avatars/914222731497730059/2911bafdcc0a8002649df6a87d2daa2a.webp', 1, 1, '2025-05-07 01:15:11'),
	('956959126133542913', 'bklucazz7152', '2025-04-20 04:57:22', 'https://cdn.discordapp.com/embed/avatars/1.png', 1, 1, '2025-05-07 01:15:11'),
	('964276304092463105', 'gringo8167', '2025-04-21 23:19:20', 'https://cdn.discordapp.com/avatars/964276304092463105/c9a1800b672899dc4a7c97b46695fa07.webp', 1, 1, '2025-05-07 01:15:11'),
	('981058500467761182', 'cupyyh', '2025-04-04 03:26:59', 'https://cdn.discordapp.com/avatars/981058500467761182/745e6c6deb8f408db276e3f971166694.webp', 1, 1, '2025-05-07 01:15:11'),
	('999097850115928064', 'vgzinnnnxl', '2025-04-09 18:19:29', 'https://cdn.discordapp.com/avatars/999097850115928064/29da470ba6173aa15a3cb32fb8415d3e.webp', 1, 1, '2025-05-07 01:15:11');

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
