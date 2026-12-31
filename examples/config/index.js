const config = {
  maptiler_key: 'get_your_own_OpIi9ZULNHzrESv6T2vL',
  // maptiler_key: 'GhNJDabtJW2KhnZWhdq0',
  cesium_key:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJub25jZSI6Im9MOHVVQ3lmN3hiWG41dUciLCJqdGkiOiI4ZmU0MWM1MC0wZWEwLTQwNjAtYmQzMi03MDY2YzkwM2IwMTkiLCJpZCI6MjU5LCJzdWIiOiJDZXNpdW1KUyIsImlzcyI6Imh0dHBzOi8vYXBpLmNlc2l1bS5jb20iLCJhdWQiOiIxLjE0OCBSZWxlYXNlIC0gRGVsZXRlIG9uIEZlYnJ1YXJ5IDEsIDIwMjciLCJpYXQiOjE3OTU1ODMzNTB9.1z-IwZ_e8nhCmU-rTFkN3gGwvBnWnTFHKA9G_6Gxf4o',
}

/** Fetch the evaluation-only token bundled with the latest CesiumJS release. */
export async function fetchCesiumToken() {
  try {
    const signal = AbortSignal.timeout(8000)
    const release = await fetch('https://registry.npmjs.org/cesium/latest', {
      signal,
    })
    if (!release.ok) throw new Error(`npm HTTP ${release.status}`)
    const { gitHead } = await release.json()
    if (!/^[a-f0-9]{40}$/i.test(gitHead)) {
      throw new Error('Missing release commit')
    }
    const source = await fetch(
      `https://raw.githubusercontent.com/CesiumGS/cesium/${gitHead}/packages/engine/Source/Core/Ion.js`,
      { signal }
    )
    if (!source.ok) throw new Error(`Ion.js HTTP ${source.status}`)
    // Read the literal without executing remote JavaScript.
    const token = (await source.text()).match(
      /\bconst\s+defaultAccessToken\s*=\s*['"]([\w-]+\.[\w-]+\.[\w-]+)['"]/
    )?.[1]
    if (!token) throw new Error('CesiumJS default token not found')
    return token
  } catch (error) {
    console.warn('Using the configured Cesium ion token', error)
    return config.cesium_key
  }
}

export default config
