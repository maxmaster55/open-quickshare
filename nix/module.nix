# programs.open-quickshare.enable: the app, always running in the tray, and its firewall ports.
self:
{
  config,
  lib,
  pkgs,
  ...
}:

let
  cfg = config.programs.open-quickshare;
in
{
  options.programs.open-quickshare = {
    enable = lib.mkEnableOption "Open QuickShare, always running in the tray";

    package = lib.mkOption {
      type = lib.types.package;
      default = self.packages.${pkgs.stdenv.hostPlatform.system}.default;
      defaultText = lib.literalMD "the package of this flake";
      description = "The Open QuickShare package to use.";
    };

    port = lib.mkOption {
      type = lib.types.port;
      default = 61811;
      description = "TCP port for transfers over the shared network.";
    };

    openFirewall = lib.mkOption {
      type = lib.types.bool;
      default = true;
      description = "Open the ports that receiving files needs.";
    };
  };

  config = lib.mkIf cfg.enable {
    environment.systemPackages = [ cfg.package ];

    systemd.user.services.open-quickshare = {
      description = "Open QuickShare";
      wantedBy = [ "graphical-session.target" ];
      partOf = [ "graphical-session.target" ];
      after = [ "graphical-session.target" ];
      # Opening a received file starts the user's own apps, so keep the session's PATH.
      enableDefaultPath = false;
      environment.OPEN_QUICKSHARE_PORT = toString cfg.port;
      serviceConfig = {
        ExecStart = "${lib.getExe cfg.package} --hidden";
        Restart = "on-failure";
        RestartSec = 3;
      };
    };

    networking.firewall = lib.mkIf cfg.openFirewall {
      # 61812: hotspot transfers. 61813: a Bluetooth transfer moving to Wi-Fi.
      allowedTCPPorts = [
        cfg.port
        61812
        61813
      ];
      # mDNS: how phones on the same network find this machine.
      allowedUDPPorts = [ 5353 ];
    };
  };
}
