// Generate a self-contained offline preview after vite build.
import { readFileSync as read, readdirSync, writeFileSync } from 'node:fs'
const index = read('dist/index.html', 'utf8')
const uri = (path, mime) => 'data:' + mime + ';base64,' + read(path).toString('base64')
const bundle = (type) =>
  read('dist/assets/' + readdirSync('dist/assets').find((file) => file.endsWith('.' + type)), 'utf8')
const css = bundle('css').replace(/@font-face\{[^}]*\}/g, (rule) => {
  if (!rule.includes('latin') && !rule.includes('vietnamese')) return ''
  return rule.replace(
    /url\((\/assets\/[^)]+)\)/g,
    (_, file) => 'url(' + uri('dist' + file, 'font/' + file.split('.').pop()) + ')',
  )
})
const photos = Object.fromEntries(
  readdirSync('dist/food').map((file) => ['/food/' + file, uri('dist/food/' + file, 'image/webp')]),
)
const js = bundle('js').replaceAll('</script', '<\\/script')
const credits = ['be-vietnam-pro', '../@fontsource-variable/lora']
  .map((name) => read('node_modules/@fontsource/' + name + '/LICENSE', 'utf8'))
  .join('\n')
const output = index
  .replace(/<link .*?>/, () => '<style>' + css + '</style>')
  .replace(
    /<script .*?<\/script>/,
    () =>
      '<script>window.kitchenImages=' +
      JSON.stringify(photos) +
      '</script><script type="module">' +
      js +
      '</script>',
  )
writeFileSync(process.argv[2] ?? '../XEM-NGAY.html', output + '\n<!--' + credits.replaceAll('--', '–') + '-->')
