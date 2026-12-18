SET NAMES utf8mb4;

CREATE TABLE equipe (
	id INT AUTO_INCREMENT PRIMARY KEY,
	nom VARCHAR(50) NOT NULL,
	ville VARCHAR(50) NOT NULL
) DEFAULT CHARSET = utf8mb4;
INSERT INTO equipe (nom, ville) VALUES
('Red Dragons', 'Paris'),
('Blue Wolves', 'Lyon'),
('Black Phoenix', 'Bordeaux'),
('Green Vipers', 'Lille');

CREATE TABLE jeu (
	id INT AUTO_INCREMENT PRIMARY KEY,
	nom VARCHAR(100) NOT NULL,
	annee_sortie INT NOT NULL
) DEFAULT CHARSET = utf8mb4;
INSERT INTO jeu (nom, annee_sortie) VALUES
('Rocket League', 2015),
('Valorant', 2020);

CREATE TABLE joueur (
	id INT AUTO_INCREMENT PRIMARY KEY,
	prenom VARCHAR(100) NOT NULL,
	nom VARCHAR(100) NOT NULL,
	pseudo VARCHAR(50) NOT NULL,
	date_inscription DATE NOT NULL,
	id_equipe INT,
	FOREIGN KEY (id_equipe) REFERENCES equipe(id)
) DEFAULT CHARSET = utf8mb4;
INSERT INTO joueur (prenom, nom, pseudo, date_inscription, id_equipe) VALUES
('Alice', 'Martin', 'Nova', '2023-09-12', 1),
('Hugo', 'Bernard', 'Blaze', '2024-01-20', 1),
('Inès', 'Moreau', 'Pixel', '2024-03-05', 2),
('Karim', 'Benali', 'Storm', '2024-11-18', 2),
('Léa', 'Petit', 'Frost', '2025-02-02', 3),
('Tom', 'Garnier', 'Ghost', '2025-06-30', NULL);

CREATE TABLE participation (
	id INT AUTO_INCREMENT PRIMARY KEY,
	id_joueur INT NOT NULL,
	id_jeu INT NOT NULL,
	manche1 INT NOT NULL DEFAULT 0,
	manche2 INT NOT NULL DEFAULT 0,
	FOREIGN KEY (id_joueur) REFERENCES joueur(id),
	FOREIGN KEY (id_jeu) REFERENCES jeu(id)
) DEFAULT CHARSET = utf8mb4;
INSERT INTO participation (id_joueur, id_jeu, manche1, manche2) VALUES
(1, 1, 12, 15),
(2, 1, 5, 9),
(3, 1, 14, 20),
(4, 1, 8, 20),
(5, 1, 16, 11),
(1, 2, 7, 10),
(2, 2, 18, 18),
(3, 2, 11, 13),
(4, 2, 12, 9),
(6, 2, 14, 17);

CREATE TABLE ancien_classement (
	id INT AUTO_INCREMENT PRIMARY KEY,
	pseudo VARCHAR(50) NOT NULL,
	points INT NOT NULL
) DEFAULT CHARSET = utf8mb4;
INSERT INTO ancien_classement (pseudo, points) VALUES
('Nova', 42),
('Blaze', 37);
