import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Nat "mo:core/Nat";

import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";


actor {
  stable var accessControlState : AccessControl.AccessControlState = AccessControl.initState();

  // Persistent state
  stable var currentMeterReadingId = 0;
  stable var currentReportId = 0;
  type MeterReadingId = Nat;
  type BoppingReportId = Nat;
  stable let userProfiles = Map.empty<Principal, UserProfile>();
  stable let meterReadings = Map.empty<MeterReadingId, MeterReading>();
  stable let boppingReports = Map.empty<BoppingReportId, BoppingReport>();

  include MixinAuthorization(accessControlState);

  // Types
  public type UserProfile = {
    name : Text;
  };

  type MeterReading = {
    id : MeterReadingId;
    date : Text;
    voltageR : Float;
    voltageY : Float;
    voltageB : Float;
    ampR : Float;
    ampY : Float;
    ampB : Float;
    powerFactor : Float;
    ltOpen : Float;
    ltClose : Float;
    htOpen : Float;
    htClose : Float;
  };

  type BoppingReport = {
    id : BoppingReportId;
    date : Text;
    itemName : Text;
    quantityUsed : Float;
    remark : Text;
    reportSubmittedBy : Text;
  };

  // MeterReading Queries
  public query ({ caller }) func getAllMeterReadings() : async [MeterReading] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view meter readings");
    };
    meterReadings.values().toArray();
  };

  public query ({ caller }) func getMeterReading(id : MeterReadingId) : async ?MeterReading {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view meter readings");
    };
    meterReadings.get(id);
  };

  // MeterReading CRUD
  public shared ({ caller }) func addMeterReading(
    date : Text,
    voltageR : Float,
    voltageY : Float,
    voltageB : Float,
    ampR : Float,
    ampY : Float,
    ampB : Float,
    powerFactor : Float,
    ltOpen : Float,
    ltClose : Float,
    htOpen : Float,
    htClose : Float,
  ) : async MeterReadingId {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can add meter readings");
    };
    currentMeterReadingId += 1;
    let id = currentMeterReadingId;
    let reading : MeterReading = {
      id;
      date;
      voltageR;
      voltageY;
      voltageB;
      ampR;
      ampY;
      ampB;
      powerFactor;
      ltOpen;
      ltClose;
      htOpen;
      htClose;
    };
    meterReadings.add(id, reading);
    id;
  };

  public shared ({ caller }) func updateMeterReading(
    id : MeterReadingId,
    date : Text,
    voltageR : Float,
    voltageY : Float,
    voltageB : Float,
    ampR : Float,
    ampY : Float,
    ampB : Float,
    powerFactor : Float,
    ltOpen : Float,
    ltClose : Float,
    htOpen : Float,
    htClose : Float,
  ) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update meter readings");
    };
    switch (meterReadings.get(id)) {
      case (null) { false };
      case (?_) {
        let updatedReading : MeterReading = {
          id;
          date;
          voltageR;
          voltageY;
          voltageB;
          ampR;
          ampY;
          ampB;
          powerFactor;
          ltOpen;
          ltClose;
          htOpen;
          htClose;
        };
        meterReadings.add(id, updatedReading);
        true;
      };
    };
  };

  public shared ({ caller }) func deleteMeterReading(id : MeterReadingId) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete meter readings");
    };
    switch (meterReadings.get(id)) {
      case (null) { false };
      case (?_) {
        meterReadings.remove(id);
        true;
      };
    };
  };

  // BoppingReport Queries
  public query ({ caller }) func getAllBoppingReports() : async [BoppingReport] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view bopping reports");
    };
    boppingReports.values().toArray();
  };

  public query ({ caller }) func getBoppingReport(id : BoppingReportId) : async ?BoppingReport {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view bopping reports");
    };
    boppingReports.get(id);
  };

  // BoppingReport CRUD
  public shared ({ caller }) func addBoppingReport(
    date : Text,
    itemName : Text,
    quantityUsed : Float,
    remark : Text,
    reportSubmittedBy : Text,
  ) : async BoppingReportId {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can add bopping reports");
    };
    currentReportId += 1;
    let id = currentReportId;
    let boppingReport : BoppingReport = {
      id;
      date;
      itemName;
      quantityUsed;
      remark;
      reportSubmittedBy;
    };
    boppingReports.add(id, boppingReport);
    id;
  };

  public shared ({ caller }) func updateBoppingReport(
    id : BoppingReportId,
    date : Text,
    itemName : Text,
    quantityUsed : Float,
    remark : Text,
    reportSubmittedBy : Text,
  ) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update bopping reports");
    };
    switch (boppingReports.get(id)) {
      case (null) { false };
      case (?_) {
        let updatedBoppingReport : BoppingReport = {
          id;
          date;
          itemName;
          quantityUsed;
          remark;
          reportSubmittedBy;
        };
        boppingReports.add(id, updatedBoppingReport);
        true;
      };
    };
  };

  public shared ({ caller }) func deleteBoppingReport(id : BoppingReportId) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete bopping reports");
    };
    switch (boppingReports.get(id)) {
      case (null) { false };
      case (?_) {
        boppingReports.remove(id);
        true;
      };
    };
  };
};
