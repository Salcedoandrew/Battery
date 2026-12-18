// Security regression tests. Dependency-free on purpose: they must run
// with plain `node --test` and no node_modules installed.
const { test } = require( 'node:test' )
const assert = require( 'node:assert' )
const fs = require( 'node:fs' )
const path = require( 'node:path' )

const app_dir = path.join( __dirname, '..' )
const pkg = JSON.parse( fs.readFileSync( path.join( app_dir, 'package.json' ), 'utf8' ) )

test( 'packaging uses an allowlist so build-time secrets cannot ship in app.asar', () => {

    // afterSign.js loads APPLEID/APPLEIDPASS/TEAMID via dotenv from
    // app/.env. electron-builder's default file set is **/* (dotfiles
    // included) and its built-in exclusions do not cover .env, so
    // without an allowlist a local notarized build would package the
    // Apple ID app-specific password into the distributed app.
    const files = pkg.build && pkg.build.files
    assert.ok( Array.isArray( files ) && files.length, 'build.files allowlist must exist' )

    // No catch-all pattern that would re-include .env or stray files
    for( const pattern of files ) {
        assert.notStrictEqual( pattern, '**/*', 'catch-all pattern re-includes .env' )
        assert.ok( !/^\*\*/.test( pattern ), `pattern ${ pattern } is a catch-all` )
        assert.ok( !pattern.includes( '.env' ), `pattern ${ pattern } must not name .env` )
        assert.ok( !pattern.includes( 'build_hooks' ), 'notarization hook must not ship' )
        assert.ok( !pattern.includes( 'test' ), 'tests must not ship' )
    }

    // The runtime entry points are still packaged (assets ship via
    // extraFiles to Resources, production deps are added by the builder)
    assert.ok( files.includes( 'main.js' ), 'main.js must be packaged' )
    assert.ok( files.some( pattern => pattern.startsWith( 'modules/' ) ), 'modules must be packaged' )

} )
