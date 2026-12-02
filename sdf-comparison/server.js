//  Serves the pages which test the SDF shapes of Graphics and Shape Game Objects. Local only.
//
//  node server.js
//
//  /build/phaser.js    the build in the phaser repo, which is expected to be beside this one.
//                      Set PHASER_REPO to use another.
//  /assets/...         the assets of this repo
//  /src/...            the examples of this repo
//  /out/...            the pictures the test pages have saved
//  POST /save?name=    saves a picture (a data URL) or a JSON file to out/
//  anything else       a file from this folder
var http = require('http');
var fs = require('fs');
var path = require('path');

var here = __dirname;
var repo = process.env.PHASER_REPO || path.resolve(here, '..', '..', 'phaser');
var examples = path.resolve(here, '..', 'public');
var out = path.join(here, 'out');
var port = parseInt(process.env.PORT || '8092', 10);

var types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };

function send (res, file)
{
    fs.readFile(file, function (error, data)
    {
        if (error)
        {
            res.writeHead(404);
            res.end('not found');

            return;
        }

        res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(data);
    });
}

function inside (root, relative)
{
    var file = path.join(root, relative);

    return (file.indexOf(root) === 0) ? file : null;
}

http.createServer(function (req, res)
{
    var url = new URL(req.url, 'http://localhost');
    var name = decodeURIComponent(url.pathname);

    if (req.method === 'POST' && name === '/save')
    {
        var target = path.basename(url.searchParams.get('name') || '');
        var chunks = [];

        req.on('data', function (chunk) { chunks.push(chunk); });
        req.on('end', function ()
        {
            var body = Buffer.concat(chunks);

            if (!/^[\w.-]+\.(png|json)$/.test(target))
            {
                res.writeHead(400);
                res.end('bad name');

                return;
            }

            if (/\.png$/.test(target))
            {
                body = Buffer.from(body.toString('utf8').replace(/^data:image\/png;base64,/, ''), 'base64');
            }

            fs.writeFile(path.join(out, target), body, function ()
            {
                res.writeHead(200);
                res.end(target);
            });
        });

        return;
    }

    var file = null;

    if (name === '/build/phaser.js') { file = path.join(repo, 'build', 'phaser.js'); }
    else if (name.indexOf('/assets/') === 0 || name.indexOf('/src/') === 0) { file = inside(examples, name); }
    else { file = inside(here, (name === '/') ? '/index.html' : name); }

    if (!file)
    {
        res.writeHead(403);
        res.end('no');

        return;
    }

    send(res, file);
}).listen(port, '127.0.0.1', function ()
{
    console.log('SDF tests on http://localhost:' + port + ', with the build in ' + repo);
});
