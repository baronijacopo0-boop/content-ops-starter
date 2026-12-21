import type { Pool, RowDataPacket } from 'mysql2/promise';
import { beats as seedBeats, licenses as seedLicenses } from '../producer/data';

// Tabelle create in automatico al primo accesso al database (niente comandi da lanciare a mano).
const tables = [
    `CREATE TABLE IF NOT EXISTS beats (
        id INT AUTO_INCREMENT PRIMARY KEY,
        slug VARCHAR(80) NOT NULL UNIQUE,
        title VARCHAR(120) NOT NULL,
        bpm SMALLINT NOT NULL,
        music_key VARCHAR(20) NOT NULL,
        duration SMALLINT NOT NULL DEFAULT 0,
        tags JSON NOT NULL,
        mood VARCHAR(60) NOT NULL DEFAULT '',
        artists JSON NOT NULL,
        description TEXT NULL,
        featured TINYINT(1) NOT NULL DEFAULT 0,
        status ENUM('active','hidden','sold') NOT NULL DEFAULT 'active',
        exclusive_available TINYINT(1) NOT NULL DEFAULT 1,
        preview_url VARCHAR(255) NOT NULL,
        artwork_url VARCHAR(255) NULL,
        peaks JSON NOT NULL,
        files JSON NOT NULL,
        sort INT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4`,
    `CREATE TABLE IF NOT EXISTS licenses (
        id VARCHAR(40) PRIMARY KEY,
        name VARCHAR(60) NOT NULL,
        price_cents INT NULL,
        files_desc VARCHAR(255) NOT NULL,
        perks JSON NOT NULL,
        deliver JSON NOT NULL,
        tagged TINYINT(1) NOT NULL DEFAULT 1,
        terms TEXT NULL,
        highlight TINYINT(1) NOT NULL DEFAULT 0,
        active TINYINT(1) NOT NULL DEFAULT 1,
        sort INT NOT NULL DEFAULT 0
    ) CHARACTER SET utf8mb4`,
    `CREATE TABLE IF NOT EXISTS promo_codes (
        code VARCHAR(40) PRIMARY KEY,
        kind ENUM('percent','fixed') NOT NULL,
        value INT NOT NULL,
        active TINYINT(1) NOT NULL DEFAULT 1,
        expires_at DATETIME NULL,
        max_uses INT NULL,
        uses INT NOT NULL DEFAULT 0,
        min_items INT NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4`,
    `CREATE TABLE IF NOT EXISTS offers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(80) NOT NULL,
        min_items INT NOT NULL,
        percent INT NOT NULL,
        active TINYINT(1) NOT NULL DEFAULT 1
    ) CHARACTER SET utf8mb4`,
    `CREATE TABLE IF NOT EXISTS orders (
        id CHAR(20) PRIMARY KEY,
        access_token CHAR(64) NOT NULL,
        email VARCHAR(190) NOT NULL,
        name VARCHAR(120) NULL,
        status ENUM('pending','paid','failed','refunded','expired') NOT NULL DEFAULT 'pending',
        subtotal_cents INT NOT NULL,
        discount_cents INT NOT NULL DEFAULT 0,
        total_cents INT NOT NULL,
        promo_code VARCHAR(40) NULL,
        offer_name VARCHAR(80) NULL,
        stripe_session_id VARCHAR(255) NULL,
        stripe_payment_intent VARCHAR(255) NULL,
        email_sent_at DATETIME NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        paid_at DATETIME NULL,
        INDEX (email), INDEX (status), INDEX (stripe_session_id)
    ) CHARACTER SET utf8mb4`,
    `CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id CHAR(20) NOT NULL,
        beat_slug VARCHAR(80) NOT NULL,
        beat_title VARCHAR(120) NOT NULL,
        license_id VARCHAR(40) NOT NULL,
        license_name VARCHAR(60) NOT NULL,
        license_terms TEXT NULL,
        price_cents INT NOT NULL,
        deliver JSON NOT NULL,
        INDEX (order_id)
    ) CHARACTER SET utf8mb4`,
    `CREATE TABLE IF NOT EXISTS downloads (
        token CHAR(48) PRIMARY KEY,
        order_item_id INT NOT NULL,
        kind VARCHAR(20) NOT NULL,
        count INT NOT NULL DEFAULT 0,
        max_count INT NOT NULL DEFAULT 10,
        expires_at DATETIME NOT NULL,
        INDEX (order_item_id)
    ) CHARACTER SET utf8mb4`,
    `CREATE TABLE IF NOT EXISTS play_stats (
        beat_slug VARCHAR(80) NOT NULL,
        day DATE NOT NULL,
        plays INT NOT NULL DEFAULT 0,
        PRIMARY KEY (beat_slug, day)
    ) CHARACTER SET utf8mb4`,
    `CREATE TABLE IF NOT EXISTS releases (
        id INT AUTO_INCREMENT PRIMARY KEY,
        slug VARCHAR(80) NOT NULL UNIQUE,
        title VARCHAR(160) NOT NULL,
        kind ENUM('ep','single','instrumental','collab','produced','video','upcoming') NOT NULL,
        artists VARCHAR(255) NOT NULL DEFAULT '',
        cover_url VARCHAR(255) NULL,
        description TEXT NULL,
        release_date DATE NULL,
        tracklist JSON NOT NULL,
        credits TEXT NULL,
        links JSON NOT NULL,
        video_url VARCHAR(255) NULL,
        published TINYINT(1) NOT NULL DEFAULT 0,
        sort INT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4`,
    `CREATE TABLE IF NOT EXISTS settings (
        k VARCHAR(60) PRIMARY KEY,
        v JSON NOT NULL
    ) CHARACTER SET utf8mb4`,
    `CREATE TABLE IF NOT EXISTS stripe_events (
        id VARCHAR(255) PRIMARY KEY,
        received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4`
];

// Formati consegnati da ogni licenza (dal sito attuale: MP3, WAV + MP3, stems + WAV + MP3)
const deliverFor: Record<string, string[]> = { mp3: ['mp3'], wav: ['wav', 'mp3'], stems: ['stems', 'wav', 'mp3'], exclusive: [] };

export async function migrate(pool: Pool) {
    for (const sql of tables) await pool.query(sql);

    const [[{ n: nBeats }]] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM beats');
    if (nBeats === 0) {
        // Primo avvio: importo il catalogo attuale del sito
        let i = 0;
        for (const b of seedBeats) {
            await pool.query(
                `INSERT INTO beats (slug,title,bpm,music_key,duration,tags,mood,artists,featured,preview_url,peaks,files,sort,created_at)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, DATE_SUB(NOW(), INTERVAL ? MINUTE))`,
                [b.slug, b.title, b.bpm, b.key, b.duration, JSON.stringify(b.tags), b.mood, '[]', b.featured ? 1 : 0, b.src, JSON.stringify(b.peaks), '{}', i, i]
            );
            i++;
        }
    }
    const [[{ n: nLic }]] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM licenses');
    if (nLic === 0) {
        let i = 0;
        for (const l of seedLicenses) {
            await pool.query(
                'INSERT INTO licenses (id,name,price_cents,files_desc,perks,deliver,tagged,highlight,sort) VALUES (?,?,?,?,?,?,?,?,?)',
                [l.id, l.name, l.price === null ? null : Math.round(l.price * 100), l.files, JSON.stringify(l.perks), JSON.stringify(deliverFor[l.id] ?? []), l.id === 'exclusive' ? 0 : 1, l.highlight ? 1 : 0, i++]
            );
        }
    }
    const [[{ n: nRel }]] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM releases');
    if (nRel === 0) {
        // Bozze NON pubblicate dei progetti indicati da Jacopo: vanno completate dal pannello
        // (copertina, data, tracklist, crediti, link). Nessun dato inventato.
        const drafts: [string, string, string, string][] = [
            ['no-pressure-vol-i', 'NO PRESSURE VOL I', 'ep', ''],
            ['fuori-season', 'FUORI SEASON', 'ep', ''],
            ['collab-limoh', 'Collaborazione con Limoh', 'collab', 'Limoh'],
            ['collab-18lion', 'Collaborazione con 18lion', 'collab', '18lion']
        ];
        let i = 0;
        for (const [slug, title, kind, artists] of drafts) {
            await pool.query('INSERT INTO releases (slug,title,kind,artists,tracklist,links,published,sort) VALUES (?,?,?,?,?,?,0,?)', [slug, title, kind, artists, '[]', '{}', i++]);
        }
    }
}
