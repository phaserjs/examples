//  map.createFromObjects with sortByY now keeps the map's order for objects which have the same y, and leaves the
//  object layer as it is. Before, objects with the same y, such as a row of coins, were created in reverse order, and
//  in the other order on the next call, and the object layer itself was sorted, so every later call saw the new order.
//  Here the objects are named a to g, in map order, and the sorted names should be b d g f a c e every time.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        //  Seven point objects, three on each of two rows, and one between
        const rows = { a: 450, b: 250, c: 450, d: 250, e: 450, f: 350, g: 250 };

        const objects = Object.keys(rows).map((name, i) => ({
            id: i + 1, name, type: '', x: 100 + i * 100, y: rows[name], width: 0, height: 0, rotation: 0, visible: true, point: true
        }));

        this.cache.tilemap.add('map', {
            format: Phaser.Tilemaps.Formats.TILED_JSON,
            data: {
                width: 25, height: 19, tilewidth: 32, tileheight: 32, orientation: 'orthogonal', renderorder: 'right-down',
                version: '1.10', tiledversion: '1.10.2', type: 'map', infinite: false, nextlayerid: 2, nextobjectid: 8,
                layers: [
                    { id: 1, type: 'objectgroup', name: 'objects', draworder: 'topdown', objects, opacity: 1, visible: true, x: 0, y: 0 }
                ],
                tilesets: []
            }
        });

        const map = this.make.tilemap({ key: 'map' });

        const names = list => list.map(entry => entry.name).join(' ');

        const first = map.createFromObjects('objects', { key: 'mushroom', sortByY: true });
        const layerAfter = names(map.getObjectLayer('objects').objects);
        const second = map.createFromObjects('objects', { key: 'mushroom', sortByY: true });

        //  Only keep the first set on screen, labelled with the order they were made in
        second.forEach(sprite => sprite.destroy());

        first.forEach((sprite, i) =>
        {
            this.add.text(sprite.x, sprite.y + 40, `${sprite.name}, #${i + 1}`, { fontFamily: 'Courier', fontSize: '16px' }).setOrigin(0.5);
        });

        const checks = [
            { label: `the first call made ${names(first)}`, pass: names(first) === 'b d g f a c e' },
            { label: `the second call made ${names(second)}`, pass: names(second) === 'b d g f a c e' },
            { label: `the object layer is still ${layerAfter}`, pass: layerAfter === 'a b c d e f g' }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
