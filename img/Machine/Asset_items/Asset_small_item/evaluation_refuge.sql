SET NAMES utf8mb4;

CREATE TABLE espece (
	id INT AUTO_INCREMENT PRIMARY KEY,
	nom VARCHAR(50) NOT NULL
) DEFAULT CHARSET = utf8mb4;
INSERT INTO espece (nom) VALUES
('Chien'),
('Chat'),
('Lapin'),
('Furet');

CREATE TABLE benevole (
	id INT AUTO_INCREMENT PRIMARY KEY,
	prenom VARCHAR(100) NOT NULL,
	nom VARCHAR(100) NOT NULL,
	email VARCHAR(100) NOT NULL UNIQUE,
	ville VARCHAR(50) NOT NULL
) DEFAULT CHARSET = utf8mb4;
INSERT INTO benevole (prenom, nom, email, ville) VALUES
('Camille', 'Roux', 'camille.roux@exemple.fr', 'Nantes'),
('Nadia', 'Cherif', 'nadia.cherif@exemple.com', 'Rennes'),
('Lucas', 'Faure', 'lucas.faure@exemple.fr', 'Nantes'),
('Emma', 'Girard', 'emma.girard@exemple.com', 'Angers'),
('Yanis', 'Lopez', 'yanis.lopez@exemple.fr', 'Rennes');

CREATE TABLE animal (
	id INT AUTO_INCREMENT PRIMARY KEY,
	nom VARCHAR(50) NOT NULL,
	date_arrivee DATE NOT NULL,
	poids_arrivee DECIMAL(4,1) NOT NULL,
	poids_actuel DECIMAL(4,1) NOT NULL,
	id_espece INT NOT NULL,
	id_benevole INT,
	FOREIGN KEY (id_espece) REFERENCES espece(id),
	FOREIGN KEY (id_benevole) REFERENCES benevole(id)
) DEFAULT CHARSET = utf8mb4;
INSERT INTO animal (nom, date_arrivee, poids_arrivee, poids_actuel, id_espece, id_benevole) VALUES
('Rex', '2024-01-15', 28.5, 30.2, 1, 1),
('Luna', '2024-02-20', 3.6, 4.2, 2, 1),
('Oslo', '2024-07-03', 19.0, 21.0, 1, 2),
('Moka', '2025-03-11', 6.1, 5.6, 2, NULL),
('Caramel', '2025-03-30', 1.6, 1.9, 3, 3),
('Nala', '2023-10-09', 31.0, 28.5, 1, 4),
('Simba', '2025-06-17', 4.4, 4.9, 2, NULL),
('Noisette', '2025-08-05', 2.3, 2.1, 3, NULL),
('Luna', '2025-09-12', 24.0, 22.5, 1, 2);

CREATE TABLE soin (
	id INT AUTO_INCREMENT PRIMARY KEY,
	id_animal INT NOT NULL,
	libelle VARCHAR(100) NOT NULL,
	date_soin DATETIME NOT NULL,
	quantite INT NOT NULL DEFAULT 1,
	prix_unitaire INT NOT NULL,
	FOREIGN KEY (id_animal) REFERENCES animal(id)
) DEFAULT CHARSET = utf8mb4;
INSERT INTO soin (id_animal, libelle, date_soin, quantite, prix_unitaire) VALUES
(1, 'Vaccin', '2024-01-16 09:30:00', 1, 45),
(1, 'Antiparasitaire', '2024-03-10 14:00:00', 2, 12),
(2, 'Vaccin', '2024-02-21 10:00:00', 1, 40),
(2, 'Stérilisation', '2024-04-05 08:30:00', 1, 90),
(3, 'Vaccin', '2024-07-04 11:15:00', 1, 45),
(4, 'Vaccin', '2025-03-12 09:00:00', 1, 40),
(4, 'Antibiotique', '2025-03-12 09:20:00', 3, 8),
(5, 'Vermifuge', '2025-04-01 16:45:00', 2, 6),
(6, 'Radiographie', '2023-10-10 10:30:00', 1, 120),
(6, 'Anti-inflammatoire', '2023-10-10 11:00:00', 5, 7),
(6, 'Vaccin', '2024-10-12 09:45:00', 1, 45),
(7, 'Vaccin', '2025-06-18 15:00:00', 1, 40);

CREATE TABLE ancien_planning (
	id INT AUTO_INCREMENT PRIMARY KEY,
	jour VARCHAR(20) NOT NULL,
	tache VARCHAR(100) NOT NULL
) DEFAULT CHARSET = utf8mb4;
INSERT INTO ancien_planning (jour, tache) VALUES
('Lundi', 'Nettoyage des box'),
('Mardi', 'Promenade des chiens');
