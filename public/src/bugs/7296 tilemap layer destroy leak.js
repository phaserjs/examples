//  #7296: Destroying a Game that rendered a TilemapLayer should let it be garbage collected.
//  This creates and destroys a Game with a TilemapLayer several times, then applies memory
//  pressure so the browser runs garbage collection, and counts how many of the destroyed
//  Games have been collected. All but the current Game should eventually be collected.

const registry = new FinalizationRegistry(id => collected.push(id));
const collected = [];
let created = 0;
let game = null;

class MainScene extends Phaser.Scene
{
    constructor ()
    {
        super({ key: 'MainScene' });
    }

    preload ()
    {
        this.load.image('walls_1x2', 'assets/tilemaps/tiles/walls_1x2.png');
    }

    create ()
    {
        const map = this.make.tilemap({ width: 200, height: 200, tileWidth: 32, tileHeight: 32 });
        const tiles = map.addTilesetImage('walls_1x2', null, 32, 64);
        const layer = map.createBlankLayer('layer1', tiles);

        layer.randomize(0, 0, map.width, map.height, [ 0, 1, 2, 3, 4, 5, 6, 7 ]);
    }
}

function createGame ()
{
    created++;

    game = new Phaser.Game({
        type: Phaser.WEBGL,
        width: 800,
        height: 600,
        backgroundColor: '#111111',
        parent: 'phaser-example',
        scene: [ MainScene ]
    });

    registry.register(game, created);
}

function destroyGame ()
{
    game.destroy(true);
    game = null;
}

//  Allocate and discard memory, to encourage the garbage collector to run
function pressure ()
{
    let junk = [];

    for (let i = 0; i < 200; i++)
    {
        junk.push(new Array(100000).fill(i));
    }

    junk = null;
}

async function run (cycles)
{
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

    for (let i = 0; i < cycles; i++)
    {
        createGame();
        await wait(1000);
        destroyGame();
        await wait(200);
    }

    createGame();

    for (let i = 0; i < 10; i++)
    {
        pressure();
        await wait(300);
    }

    const result = `Created ${created} Games, destroyed ${created - 1}, collected ${collected.length}: [ ${collected.sort((a, b) => a - b).join(', ')} ]`;

    console.log(result);

    window.leakResult = result;

    document.title = result;
}

run(6);
