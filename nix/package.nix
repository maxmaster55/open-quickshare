{
  lib,
  rustPlatform,
  cargo-tauri,
  nodejs,
  pnpm_10_latest,
  fetchPnpmDeps,
  pnpmConfigHook,
  protobuf,
  pkg-config,
  wrapGAppsHook3,
  dbus,
  glib-networking,
  libayatana-appindicator,
  libsoup_3,
  openssl,
  webkitgtk_4_1,
  iw,
  networkmanager,
  xdg-utils,
  glowgrid,
}:

rustPlatform.buildRustPackage (finalAttrs: {
  pname = "open-quickshare";
  version = (lib.importTOML ../app/main/src-tauri/Cargo.toml).package.version;

  src = lib.fileset.toSource {
    root = ../.;
    fileset = lib.fileset.unions [
      ../app
      ../core_lib
    ];
  };

  cargoRoot = "app/main/src-tauri";
  buildAndTestSubdir = finalAttrs.cargoRoot;
  cargoHash = "sha256-CGGL74kCnYkEKFxY5+REjo9n2I1IB+akyrvN297J2VQ=";

  pnpmRoot = "app/main";
  pnpmDeps = fetchPnpmDeps {
    inherit (finalAttrs) pname version src;
    pnpm = pnpm_10_latest;
    sourceRoot = "${finalAttrs.src.name}/app/main";
    fetcherVersion = 3;
    hash = "sha256-mGh7io/U+2F7PH/5Q//1Cgg9AW9XPGH43YhbTyLr3Kk=";
  };

  # The tray library is loaded by name at run time.
  postPatch = ''
    substituteInPlace $cargoDepsCopy/*/libappindicator-sys-*/src/lib.rs \
      --replace-fail "libayatana-appindicator3.so.1" "${libayatana-appindicator}/lib/libayatana-appindicator3.so.1"
  '';

  nativeBuildInputs = [
    cargo-tauri.hook
    nodejs
    pnpm_10_latest
    pnpmConfigHook
    pkg-config
    protobuf
    wrapGAppsHook3
  ];

  buildInputs = [
    dbus
    glib-networking
    libayatana-appindicator
    libsoup_3
    openssl
    webkitgtk_4_1
  ];

  env = {
    OPENSSL_NO_VENDOR = 1;
    GLOWGRID_DIR = "${glowgrid}";
  };

  # The .deb's alias for pre-0.19 installs; it points at /usr/bin.
  postInstall = ''
    rm -f $out/bin/rquickshare
  '';

  # nmcli and iw host the hotspot used when there is no shared Wi-Fi.
  preFixup = ''
    gappsWrapperArgs+=(--prefix PATH : ${
      lib.makeBinPath [
        iw
        networkmanager
        xdg-utils
      ]
    })
  '';

  meta = {
    description = "Quick Share for Linux: share files with Android over Wi-Fi or Bluetooth";
    homepage = "https://github.com/maxmaster55/open-quickshare";
    license = lib.licenses.gpl3Plus;
    mainProgram = "open-quickshare";
    platforms = lib.platforms.linux;
  };
})
