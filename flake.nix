{
  description = "Open QuickShare: Quick Share for NixOS, in the Glowgrid pixel style";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.05";
    # The Glowgrid design system: colours, fonts, components and icons are compiled into the UI.
    # A system config that has this input too can make it follow its own:
    #   open-quickshare.inputs.pixel_design_system.follows = "pixel_design_system";
    pixel_design_system = {
      url = "github:maxmaster55/pixel_design_system/noita";
      flake = false;
    };
  };

  outputs = { self, nixpkgs, pixel_design_system }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" ];
      forAll = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
    in
    {
      packages = forAll (pkgs: {
        default = pkgs.callPackage ./nix/package.nix { glowgrid = pixel_design_system; };
      });

      nixosModules.default = import ./nix/module.nix self;
    };
}
