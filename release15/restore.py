"""Restore the public SmartKitchen 15 distribution, verifying every file."""
import hashlib
from pathlib import Path
from urllib.request import urlopen
from tempfile import NamedTemporaryFile

BASE = 'https://smartkitchen-ai-kaodang.kao-dang-7986.chatgpt.site/'
ROOT = Path(__file__).resolve().parent / 'dist'

def digest(data):
    return hashlib.sha256(data).hexdigest()

def restore():
    for record in MANIFEST.splitlines():
        expected, name = record.split()
        dest = ROOT / name
        if dest.is_file() and digest(dest.read_bytes()) == expected:
            continue
        if dest.exists():
            raise RuntimeError(f'{name} has local changes. Move it aside first.')
        with urlopen(BASE + name, timeout=120) as response:
            data = response.read(64 * 1024 * 1024)
        if digest(data) != expected:
            raise ValueError(f'Unexpected release content at {name}')
        dest.parent.mkdir(parents=True, exist_ok=True)
        with NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
            tmp.write(data)
        Path(tmp.name).replace(dest)
    print(len(MANIFEST.splitlines()), 'verified files')

MANIFEST = """
3dfad5792911b486d72b6e9a85220586871df30e11a1ffd9889b828d4d865360 ai/768467f64fb8-0.bin
742e36a16fe6864072ba13d579965957b942427f505117068b9f450ed50ed1b5 ai/768467f64fb8-1.bin
0123abf669eac7c6651f05edf0f6e0c7e6f688cd2aadae5d11900ddb5c82deef ai/768467f64fb8-2.bin
582873f936d280b161728801cc2b5244f0930086f73b5297c9e00d179f67cd89 ai/ORT-LICENSE.txt
d39ee0637e6de478654396a7d7bb25c09f0a25983de49573b49610b30fc11bc8 ai/SOURCES.txt
0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0 ai/ULTRALYTICS-LICENSE.txt
f1716f79cee39e3b0152d95b40b03dac0c328dc2eb5b71b74d2f2f7ea0f0518f ai/cfd7490764a6-0.bin
02eae75a75bf0f06a3e2cd7376e26afe0825a0fc8f27979064be83cf14184a57 ai/cfd7490764a6-1.bin
491a616a2ad626c99b393588a665508708a2e91b67f95f8809edc48b25307f82 ai/cfd7490764a6-2.bin
3cf4dd1ed8bc50582d7a4cc0c69b80ba282b5fe79aaca5221c66fe935a3cf97c ai/deep-6807ab13-0.bin
e1a6f4837e3136e1b442da20ec121ac8a23cf23f7d82b948b3a0831717d9634a ai/deep-6807ab13-1.bin
cf7eb7762bd85f31dd014fa6e49e444ff15d161e7809c4728d3d8c2b89b89b9f ai/deep-6807ab13-2.bin
3db865ba09f7fd08d00298785c8c8a059d5232b7bba625f6a10df22d767ee7e4 ai/deep-6807ab13-3.bin
eb1964fb0a5f054321570d47e763964306c29f511d549049c003c44f06cd82da ai/deep-6807ab13-4.bin
e0986360a7352c2e4ff878f6101a8d3fe7a8db9584207f0695672fdceb07ff4f ai/deep-6807ab13-5.bin
6e0cde9514cacdf417b9f5e65016ea4c861c78ce9f092d3b2fa57f80bb916a75 ai/ingredient-v3.onnx
52c74f3885b306368944c3073b5009da550ef2e5e09751c8ccdd55925915cdd8 ai/ingredient-v5a.onnx
30dd851d9c00622940500f71ddd2ff8820c5cb65270816080175b958705385a8 ai/ort-wasm-simd-threaded.mjs
71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4 ai/ort-wasm-simd-threaded.wasm
6ef726f355b791129f7ddf3f62e7877a16b9b777abe87004b8ab306e6b9cf265 ai/ort.wasm.min.mjs
03d1b589cff172e1a670b3573e731d3380bc326f80cf83b0d3504e3188e2e074 assets/be-vietnam-pro-latin-400-normal-PpnXBOrz.woff2
c0190200223755a3c52bb47b9cf6c3604f19288599cfbbe5026904d5d439f7d7 assets/be-vietnam-pro-latin-400-normal-bXgqVju9.woff
b621f77d35f777023aa11ca524462d511b4b28a813adbc0e9d15a10fc61dfe4e assets/be-vietnam-pro-latin-500-normal-B6LVzGNe.woff2
0a905f6bc6f1120d20ad3dde690989db3149a98227026f2de47dca6aef71edab assets/be-vietnam-pro-latin-500-normal-BJkVuMHw.woff
f900efb46ec81e9ff6017c6868f3f47cebde34ac87da16cc587da0e0b1f4c1d4 assets/be-vietnam-pro-latin-600-normal-5IO4e7bK.woff
9503dec2a7c532c8331e9600bcafea287a4fd208573b8668d85ab8d8de1863c7 assets/be-vietnam-pro-latin-600-normal-BZDkUTrt.woff2
f44cc3417bd1fcbddaaec0c02d5383dfcf34a16ef1fc32f8cf179ea4a468861b assets/be-vietnam-pro-latin-700-normal-C2EtzaOi.woff
a193dd87699bd2e18ddf72dc271493ea82a23dad9f5c334d9f2a257b1e05fc30 assets/be-vietnam-pro-latin-700-normal-DlW1Zbsh.woff2
f7a2811e471c2973a1179ce39da3ad6bb8082381aa8d1535ccfcbc3d6d78a052 assets/be-vietnam-pro-latin-ext-400-normal-CiZNW1ec.woff2
efff7513dcb30c597007e5d55f8fe5563d0023b276b120b711fad71e0845a9d5 assets/be-vietnam-pro-latin-ext-400-normal-DYBYyMQr.woff
efa04a80e26991987639ada83ea6eeecdebedb8012f8999ae6805fff20f9456d assets/be-vietnam-pro-latin-ext-500-normal-CK0UkkKf.woff
947d592eb7676914507ff68fc11fcf2cfdecd6ebaf0fa2af6047f66a63ea7d0f assets/be-vietnam-pro-latin-ext-500-normal-h0Fp6aX0.woff2
20cc75daeaaaa0fa8af2b616b2de2b2900f0ce14ae8e9faa47d272cedd93827f assets/be-vietnam-pro-latin-ext-600-normal-BNd8euf0.woff2
4143c6d457aca1bc2d395a5954b9c62ada458fc2b9395c2a63cc69a13c55db53 assets/be-vietnam-pro-latin-ext-600-normal-BeUwKxhG.woff
f3e8165ac1f16aa7967f7368ebc2b1189acc54abf540312ff97463ed9205af21 assets/be-vietnam-pro-latin-ext-700-normal-4Hjo2OtD.woff
33d57e5bd840b03921568e08d2be1082d453e55f1ba55f421e41a1aa54e12601 assets/be-vietnam-pro-latin-ext-700-normal-C8_gqRu2.woff2
4d50c7991ca377aef28fb1fb24d4ce7ea64d69f6bd2661e7e74fb9d9fef11dc0 assets/be-vietnam-pro-vietnamese-400-normal-BuGn0gnm.woff
dc085e2fba3414e5c5bf1e6172f921a9f81c5859946a4ed3d63c1e470d96a9e2 assets/be-vietnam-pro-vietnamese-400-normal-CRcqvyg1.woff2
6b81283a46623b9a99bc7a1800f936549ead1f871d1dfcd803ddcd18c433a7d8 assets/be-vietnam-pro-vietnamese-500-normal-CfdwVo8-.woff
86341610cbe907eecf461c9159c168d5efb52bb1a33963813a08f520555d8e66 assets/be-vietnam-pro-vietnamese-500-normal-DREgrEoJ.woff2
2d68010bd89add4c477e9c9c3ef29b78a68f76439309f4633c91a8674e9ba751 assets/be-vietnam-pro-vietnamese-600-normal-DkpCIyan.woff
97658c6f9a384f29a3005c3d96e2a0d1c810192cf68979071c290f5a377a9f99 assets/be-vietnam-pro-vietnamese-600-normal-nyU-ZL2p.woff2
4fa311d11645e588ac98d0e665920fd55eb0eb624c600d9e5dd007f4b9d5159c assets/be-vietnam-pro-vietnamese-700-normal-By_5yT39.woff
4f58af2d1c3e28a9ba14c51c82db2751d78344b75bdcb34de24a1031ebe59da6 assets/be-vietnam-pro-vietnamese-700-normal-Csr0PCuG.woff2
481b1438a342c959eeb0439f2607b641e011f65088877bc620fe0cdd5d372edf assets/index-B_fjlEML.css
ffef5d224cf3678ac68717331464fd423fab93094cd712bf5d850fc09b91f19f assets/index-final15.js
b67b0f50d1d03fc36a1b3ded113de24a0ab71b838cc27e493d4f62cea00be99b assets/lora-cyrillic-ext-wght-italic-Cgu7qCFu.woff2
0e523e4bc3c6308f002a3208ea2990cb4f64282d4fbb67c12f5726d13b66eef6 assets/lora-cyrillic-ext-wght-normal-YcVxMP-u.woff2
405b30a5bea8b70446e08e40e5d70b7bf5262ef3c4a9e4f3e4672e079a01a4cd assets/lora-cyrillic-wght-italic-BWw7-oF9.woff2
c57d9ca3bd42e6bc093badc7744dd2059a78f66a3a4dc6ca40574480c870f553 assets/lora-cyrillic-wght-normal-UWPuZLjM.woff2
45f989df83f3a9f40007d2ecdea98bff248c8767a1a0bbe60e94fb37b605ecee assets/lora-latin-ext-wght-italic-BC6VAxdc.woff2
2a2d9c22c9863086a23f5013fede1428585321812b25f2662542c39d02967c5e assets/lora-latin-ext-wght-normal-C2Wlntb9.woff2
d824d807d4d832d12c87932d0b8ec1314dcfd502157a56dee6bb04cf8a3768ae assets/lora-latin-wght-italic-DBI-iqMr.woff2
ddb8c66035104e233fc024669183aad3738b6daa16deee2ebb1241bd0f98ace1 assets/lora-latin-wght-normal-BiLcIKcI.woff2
49e796554ee2343f0d7a7f111d5dbc64fc5da47ad7168734e9a2d1f302ef3245 assets/lora-math-wght-italic-CnuSFIyO.woff2
a8c4cb778ab6202d22bdea2ccc8d7e7caf802cfe0a7ce37df7b212f82341468f assets/lora-math-wght-normal-sOy7rEfW.woff2
db2a8b067f0fd836ae1e5155575a1afdb93e7ebc07b4680c4c2438e69e37515f assets/lora-symbols-wght-italic-BMZuTBzt.woff2
2df52199eac56e2ec7a735e609bb151bdab79422c3e73948f4b6580c66bb5a50 assets/lora-symbols-wght-normal-DQ5VrUkH.woff2
3acfc1db6992c092405884cf12763e512e21229cc040a1eea94549869006736a assets/lora-vietnamese-wght-italic-BGkqizij.woff2
98c22de85f6e83bcd6ae1a443e12e256fbc8de7142bec4f76b059f8ff9c2797e assets/lora-vietnamese-wght-normal-CfJ7gtf3.woff2
3587fa534fcd8852a3f8fc6d4d6ee316544e83c6efc95ab25e646952906e9317 bowl.svg
78c501c7d26fdac48fbea59b10af2e33181b359ddf3e87928c0d6985f108169c boxes-core.js
58d3bed3a5dcb0710e0cb4168e13c4193433fe658c3468c597ee84c5d0ef1a9a combined-v2.mjs
651eb6f35b3960e19bdb0a09e1f1bc9acd96cf8cbfe18ce519af59da1b27702c core13.js
38a9e01921ba54cc18f699278128d989951e7d647a24c07c875c5a92d4fd7e9d expiry14.css
185c2341ad28a337d03047c0bab8defce28d410125e57e54127c9bb877f03f7b expiry14.mjs
bb696c49693d235e209aed21c92900fc1055bf355a1b3ee34a8d597de9bde1f9 fonts-license.txt
77da3db1ab3844106c52ee3e44cf1c117218ffbdcf3d3bd1a914e9a68332d6f1 food/0-0.webp
3bd0037c4ae7bc60804363fdb2424e9cf46ce35815ddebb7e7f10da7a8fc9445 food/0-1.webp
1beadd5f5dce4f813cec757b5112a82f301203e605dc0ef2f200fd26d6b73e7e food/0-2.webp
1eeca441c1c51235a866a7cb8289769a9dc91c449714ab0dae04b9a7fe1960c3 food/0-3.webp
45ebe258b51349ac4c27e6f89ac0a7549b640b015e5f8c7414b77d869cc9c3aa food/1-0.webp
4321b564f83bbb2e1f16ee696b7e1c061744854dad6ec2bcc7875b8d12dccfae food/1-1.webp
8c72c8c491479935b69051bbbd8c30ee17cb93a41a22ea9ebd385eefddfe4589 food/1-2.webp
2ad37d8149eba9fbb92859f2fcb945a77a50f4528314ff7d5ee1497c3826ff8a food/1-3.webp
2bea5ed8fa818a1816491d5a3a73eafba5ca77d7ecc65e526ecc29c679f675d7 food/2-0.webp
8dced42cc2919c757c72212b4baae1c83d6703da5eacfd0ac8f35c963d6e8152 food/2-1.webp
01dce02804c821935b990441aaab405c518ef35c5a5341927b51b982114be8e3 food/2-2.webp
c00efb322ccef034cb4c03a7e194f1bc2da389d9b3484c8ea9abee4441b6a118 food/2-3.webp
5f9ad796a49f7e315936479cc4a5346d3cb9e514a6d12dae6b7a1b0a17d6eef2 food/3-0.webp
f98ef6684011a554473e3a1b0aadc98c9f6ae7225f0ff853a904cb5c2495885e food/3-1.webp
cd35d257f172008ed5431e400f8421f41f3c2534f68d38778d67ec8d40006364 food/3-2.webp
572ac05e044c9e6192de5e6461242be0e937d7a766b078fbff0820d325ffbcd2 food/3-3.webp
e14f5b8b5855c4e3331e260cc3c30d8bfa0442befca8221b7967c1adec0390d7 food/4-0.webp
6740a0b43c9cfd6da3c6b49f9a142e68e6eb0c589f82deff3148c37f7ad8341f food/4-1.webp
c6673e085eb668c47c7d15597a4c14d1c9305733b00e5b8752f59a201d4b81f2 food/4-2.webp
6faed6af53d5bb7fc902e83fa85305cb0a5d086d98d00b02fe9ac8a7229b8a56 food/4-3.webp
f6b5cc9f794e60b6c78be614c8ea6e3bfd72c110d9ac996b20e21f76fa5c12d9 food/cover.webp
a8eafbce90822b0f33ae83724a678bf7902ce643f2dfb001af3c16ff493e00f2 index.html
bdeb37f77da059d37d8f9c104018072f5ce34379b3a5bfe1c4d9b5a45310b821 kitchen15.css
274b00b20b7052107c9126cc6907b64cbd688ad4f39367f04aaf0a70344ab39d kitchen15.mjs
c2475bdd46322f5ad40ca597fb8b2ffb876b266ff1920e9794e0080198c7ca77 scan-multi.js
10979860e1701db7bbd77599a1c47e000f6be18f356dc7b8cf9d35189a296029 scan-plan.css
195f86c8b381a0bb799c598c336ca925faf050ffe462748814ce478e900290e9 scan-policy.mjs
6ca44eceab258c8fee458d6a9bc14cea92173cf8d51d305b3ca9dc872bebffbe worker-multi.js
""".strip()

if __name__ == "__main__":
    restore()
