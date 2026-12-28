'use strict';
(function(root){
 const TIMELINE_ROWS=[["ARR","h5","5. A/C chocked & coned"],["ARR","h6","6. Walk around check (see B)"],["ARR","h7","7. Door open & receive documents"],["ARR","h8","8. Pax disembarkation"],["ARR","offloadBag","Offload 1st → last bag"],["ARR","offloadCargo","Offload last cargo"],["DEP","h9","9. Refuelling"],["DEP","h10","10. Catering"],["DEP","h11","11. Cabin cleaning"],["DEP","h12","12. Crew on board"],["DEP","h13","13. Flight plan check"],["DEP","h14","14. Boarding call"],["DEP","h15","15. Check latest LIR before loading"],["DEP","h16","16. Confirm baggage matched"],["DEP","h17","17. Pax embarkation"],["DEP","h18","18. Confirm final load with W&B"],["DEP","h19","19. Final info provided to crew"],["DEP","h20","20. Cargo holds door closed"],["DEP","h21","21. Cabin door closed"],["DEP","h22","22. Equipment, chocks/cones removed"],["DEP","h23","23. Walk around check (see B)"],["DEP","h24","24. Pushback"],["DEP","onloadCargoMailTime","Cargo/mail check"],["DEP","onloadCargo","Onload 1st → last cargo"],["DEP","onloadBag","Onload 1st → last bag"],["DEP","checkInClosedTime","Check-in closed"]];

 // V5.56: use the template's visual rows, not the historical field-array insertion order.
 function orderedTimeFields(f,definitions,timeOnly=true){
  const pageOrder=new Map(f.pages.map((p,i)=>[p.id,i]));
  const numbered=d=>/^(?:f421_)?h(\d+)(?:Start|Finish)$/.exec(d.key);
  const block=d=>['fsags421','fsags423'].includes(f.id)&&numbered(d)?0:1;
  const result=[];
  for(const page of f.pages)for(const part of [0,1]){
   const rows=[];
   const list=definitions.filter(d=>(!timeOnly||d.type==='time')&&d.pageId===page.id&&(!timeOnly?part===1:block(d)===part)).slice().sort((a,b)=>a.y+a.h/2-(b.y+b.h/2)||a.x-b.x);
   for(const d of list){const center=d.y+d.h/2;const row=rows.at(-1);if(row&&Math.abs(center-row.center)<=Math.min(row.height,d.h)*.45){row.fields.push(d);row.height=Math.min(row.height,d.h)}else rows.push({center,height:d.h,fields:[d]})}
   for(const row of rows)result.push(...row.fields.sort((a,b)=>a.x-b.x||a.y-b.y));
  }
  return result
 }
 function timeEntryKeys(f,keys){const defs=new Map(f.fields.map(d=>[d.key,d]));const times=orderedTimeFields(f,keys.map(k=>defs.get(k)).filter(Boolean));let i=0;return keys.map(k=>defs.get(k)?.type==='time'?times[i++].key:k)}
 const TIME_LABELS={h5:'CHOCK ON',h6:'WALK AROUND ARR',h7:'DOOR OPEN',h8:'PAX DISEMBARK',offloadBag:'BAG OFFLOAD',offloadCargo:'CARGO OFFLOAD',h12:'CREW ON BOARD',h14:'BOARDING CALL',onloadCargoMailTime:'CARGO / MAIL CHECK',h16:'BAG MATCHED',onloadCargo:'CARGO ONLOAD',onloadBag:'BAG ONLOAD',h17:'PAX EMBARKATION',h18:'FINAL LOAD',h19:'FINAL INFO CREW',h20:'CARGO DOOR CLOSED',h21:'CABIN DOOR CLOSED',h22:'EQUIPMENT / CHOCK OFF',h23:'WALK AROUND DEP',h24:'PUSHBACK',h9:'REFUELLING',h10:'CATERING',h11:'CABIN CLEANING',h13:'FLIGHT PLAN CHECK',h15:'CHECK LATEST LIR BEFORE LOADING',checkInClosedTime:'CHECK-IN CLOSED'};
 function quickLabel(d){const k=d.key.replace(/^f(?:421|551)_/,'');const base=k.replace(/(?:Start|Finish)$/,'');if(TIME_LABELS[base])return TIME_LABELS[base]+(/Start$/.test(k)?' · START':/Finish$/.test(k)?' · FINISH':'');return d.label}
 const QUICK_GROUPS={"fsags423":[{"title":"THÔNG TIN CHUYẾN","kind":"grid","keys":["date","fltBefore","fltAfter","acType","regn","bayBefore","bayAfter","route1","route2","route3","sta","eta","std","etd","turnaround","departure","nightStop"]},{"title":"MỐC GIỜ · ĐẾN","kind":"time","keys":["h5Start","h6Start","h7Start","h8Start","h8Finish","offloadBagStart","offloadBagFinish","offloadCargoStart","offloadCargoFinish"]},{"title":"MỐC GIỜ · ĐI","kind":"time","keys":["h12Start","h14Start","onloadCargoMailTime","h16Start","onloadCargoStart","onloadCargoFinish","onloadBagStart","onloadBagFinish","h17Start","h17Finish","h18Start","h19Start","h20Start","h21Start","h22Start","h23Start","h24Start"]},{"title":"MỐC GIỜ · KHÁC","kind":"time","keys":["h9Start","h9Finish","h10Start","h10Finish","h11Start","h11Finish","h13Start","h15Start","checkInClosedTime"]},{"title":"HÀNH KHÁCH · ĐẾN","kind":"pax","keys":["arrPaxTTL","arrPaxC","arrPaxY","arrPaxI"]},{"title":"BOOKING","kind":"pax","keys":["bookingF","bookingC","bookingY"]},{"title":"HÀNH KHÁCH · ĐI","kind":"pax","keys":["depPaxTTL","depPaxC","depPaxY","depPaxI"]},{"title":"BOARDING · LẦN 1","kind":"boarding","keys":["boardTime1","b1ADL","b1CHD","b1INF","b1TOTAL","b1TotalBags"]},{"title":"BOARDING · LẦN 2","kind":"boarding","keys":["boardTime2","b2ADL","b2CHD","b2INF","b2TOTAL","b2TotalBags"]},{"title":"BOARDING · LẦN 3","kind":"boarding","keys":["boardTime3","b3ADL","b3CHD","b3INF","b3TOTAL","b3TotalBags"]},{"title":"SPECIAL INFO · ĐẾN","kind":"grid","keys":["topWCHR","topUM","topINAD","topSTCH","topVIP","othersTop"]},{"title":"SPECIAL INFO · ĐI","kind":"grid","keys":["bottomWCHR","bottomUM","bottomINAD","bottomSTCH","bottomVIP"]},{"title":"HÀNH LÝ / HÀNG · ĐẾN","kind":"grid","keys":["priorityBag","yBag","arrCargo","arrMail","arrSpecial","transit","offloadInfo"]},{"title":"HÀNH LÝ / HÀNG · ĐI","kind":"grid","keys":["lirNotoc","depCargo","depMail","depSpecial","estimatedBag"]},{"title":"NHÂN LỰC / TRANG THIẾT BỊ","kind":"grid","keys":["operatorBefore","operatorAfter","porterBefore","porterAfter","passengerStepBefore","passengerStepAfter","conveyorBefore","conveyorAfter","tractorBefore","tractorAfter","gpu","acu","asu","highlift","lavatory","potable"]},{"title":"KIỂM TRA AN TOÀN / PHỤC VỤ","kind":"check","keys":["park0Arr","park0Dep","park1Arr","park1Dep","park2Arr","park2Dep","park3Arr","cargoArr","cargoDep","seqArr","seqDep","postDeparture","park3Dep"]},{"title":"CHẬM CHUYẾN / GHI CHÚ","kind":"grid","keys":["redName","arrDelayNo","arrDelayYes","arrDelayMins","arrRemarks","depDelayNo","depDelayYes","depDelayMins","depDelayReason","depRemarks","continuation","airComments","lmcDetails"]},{"title":"OFFLOAD · LẦN 1","kind":"grid","keys":["bag0pcs","bag0dest","bag0tag","bag0notified","bag0uldNo","bag0uldPos","bag0completed","bag0reload","bag0pos"]},{"title":"OFFLOAD · LẦN 2","kind":"grid","keys":["bag1pcs","bag1dest","bag1tag","bag1notified","bag1uldNo","bag1uldPos","bag1completed","bag1reload","bag1pos"]},{"title":"OFFLOAD · LẦN 3","kind":"grid","keys":["bag2pcs","bag2dest","bag2tag","bag2notified","bag2uldNo","bag2uldPos","bag2completed","bag2reload","bag2pos"]},{"title":"OFFLOAD · LẦN 4","kind":"grid","keys":["bag3pcs","bag3dest","bag3tag","bag3notified","bag3uldNo","bag3uldPos","bag3completed","bag3reload","bag3pos"]},{"title":"OFFLOAD · LẦN 5","kind":"grid","keys":["bag4pcs","bag4dest","bag4tag","bag4notified","bag4uldNo","bag4uldPos","bag4completed","bag4reload","bag4pos"]},{"title":"OFFLOAD · LẦN 6","kind":"grid","keys":["bag5pcs","bag5dest","bag5tag","bag5notified","bag5uldNo","bag5uldPos","bag5completed","bag5reload","bag5pos"]},{"title":"XÁC NHẬN / CHỮ KÝ","kind":"grid","keys":["representativeSig","representativeName","coordArrName","coordDepName","sigArr","sigDep"]}],"fsags421":[{"title":"THÔNG TIN CHUYẾN","kind":"grid","keys":["f421_date","f421_fltBefore","f421_fltAfter","f421_acType","f421_regn","f421_bayBefore","f421_bayAfter","f421_route1","f421_route2","f421_route3","f421_sta","f421_eta","f421_std","f421_etd","f421_turnaround","f421_departure","f421_nightStop"]},{"title":"MỐC GIỜ · ĐẾN","kind":"time","keys":["f421_h5Start","f421_h6Start","f421_h7Start","f421_h8Start","f421_h8Finish"]},{"title":"MỐC GIỜ · ĐI","kind":"time","keys":["f421_h12Start","f421_h14Start","f421_h16Start","f421_h17Start","f421_h17Finish","f421_h18Start","f421_h19Start","f421_h20Start","f421_h21Start","f421_h22Start","f421_h23Start","f421_h24Start"]},{"title":"MỐC GIỜ · KHÁC","kind":"time","keys":["f421_h9Start","f421_h9Finish","f421_h10Start","f421_h10Finish","f421_h11Start","f421_h11Finish","f421_h13Start","f421_h15Start"]},{"title":"HÀNH KHÁCH · ĐẾN","kind":"pax","keys":["f421_arrPaxTTL","f421_arrPaxC","f421_arrPaxY","f421_arrPaxI"]},{"title":"BOOKING","kind":"pax","keys":["f421_bookingF","f421_bookingC","f421_bookingY"]},{"title":"HÀNH KHÁCH · ĐI","kind":"pax","keys":["f421_depPaxTTL","f421_depPaxC","f421_depPaxY","f421_depPaxI"]},{"title":"BOARDING · LẦN 1","kind":"boarding","keys":["f421_boardTime1","f421_b1ADL","f421_b1CHD","f421_b1INF","f421_b1TOTAL","f421_b1TotalBags"]},{"title":"BOARDING · LẦN 2","kind":"boarding","keys":["f421_boardTime2","f421_b2ADL","f421_b2CHD","f421_b2INF","f421_b2TOTAL","f421_b2TotalBags"]},{"title":"BOARDING · LẦN 3","kind":"boarding","keys":["f421_boardTime3","f421_b3ADL","f421_b3CHD","f421_b3INF","f421_b3TOTAL","f421_b3TotalBags"]},{"title":"SPECIAL INFO · ĐẾN","kind":"grid","keys":["f421_topWCHR","f421_topUM","f421_topINAD","f421_topSTCH","f421_topVIP","f421_othersTop","f421_othersTop2"]},{"title":"SPECIAL INFO · ĐI","kind":"grid","keys":["f421_bottomWCHR","f421_bottomUM","f421_bottomINAD","f421_bottomSTCH","f421_bottomVIP"]},{"title":"NHÂN LỰC / TRANG THIẾT BỊ","kind":"grid","keys":["f421_highlift","f421_lavatory","f421_potableWater","f421_gpu","f421_acu","f421_asu"]},{"title":"KIỂM TRA AN TOÀN / PHỤC VỤ","kind":"check","keys":["f421_park1Arr","f421_park1Dep","f421_park2Arr","f421_park2Dep","f421_park3Arr","f421_park3Dep","f421_park4Arr","f421_postDeparture"]},{"title":"CHẬM CHUYẾN / GHI CHÚ","kind":"grid","keys":["f421_arrDelayNo","f421_arrDelayYes","f421_arrDelayMins","f421_arrRemarks","f421_lmcDetails","f421_depDelayNo","f421_depDelayYes","f421_depDelayMins","f421_depDelayReason","f421_depRemarks","f421_continuation","f421_continuation2"]},{"title":"OFFLOAD · LẦN 1","kind":"grid","keys":["f421_offPcs1","f421_offDest1","f421_offTag1","f421_offNotified1","f421_offUld1","f421_offCompleted1","f421_offReloadTime1","f421_offReloadPos1"]},{"title":"OFFLOAD · LẦN 2","kind":"grid","keys":["f421_offPcs2","f421_offDest2","f421_offTag2","f421_offNotified2","f421_offUld2","f421_offCompleted2","f421_offReloadTime2","f421_offReloadPos2"]},{"title":"OFFLOAD · LẦN 3","kind":"grid","keys":["f421_offPcs3","f421_offDest3","f421_offTag3","f421_offNotified3","f421_offUld3","f421_offCompleted3","f421_offReloadTime3","f421_offReloadPos3"]},{"title":"OFFLOAD · LẦN 4","kind":"grid","keys":["f421_offPcs4","f421_offDest4","f421_offTag4","f421_offNotified4","f421_offUld4","f421_offCompleted4","f421_offReloadTime4","f421_offReloadPos4"]},{"title":"OFFLOAD · LẦN 5","kind":"grid","keys":["f421_offPcs5","f421_offDest5","f421_offTag5","f421_offNotified5","f421_offUld5","f421_offCompleted5","f421_offReloadTime5","f421_offReloadPos5"]},{"title":"OFFLOAD · LẦN 6","kind":"grid","keys":["f421_offPcs6","f421_offDest6","f421_offTag6","f421_offNotified6","f421_offUld6","f421_offCompleted6","f421_offReloadTime6","f421_offReloadPos6"]},{"title":"XÁC NHẬN / CHỮ KÝ","kind":"grid","keys":["f421_representativeSig","f421_representativeName","f421_sigArr","f421_sigDep","f421_coordArrName","f421_coordDepName"]}],"fsags551":[{"title":"THÔNG TIN CHUYẾN","kind":"grid","keys":["f551_date","f551_fltBefore","f551_fltAfter","f551_acType","f551_regn","f551_bay","f551_route1","f551_route3","f551_sta","f551_eta","f551_ata1","f551_ata2","f551_std","f551_etd","f551_atd1","f551_atd2","f551_turnaround","f551_arrivalOnly","f551_departureOnly"]},{"title":"HÀNH LÝ / HÀNG · ĐẾN","kind":"grid","keys":["f551_arrFCBag","f551_arrYBag","f551_arrCargo","f551_arrMail","f551_arrSpecial","f551_transit_bag","f551_actual_bag","f551_transit_cargo","f551_actual_cargo","f551_transit_mail","f551_actual_mail"]},{"title":"HÀNH LÝ / HÀNG · ĐI","kind":"grid","keys":["f551_lirNotoc","f551_depCargo","f551_depMail","f551_depSpecial","f551_estimatedBag","f551_briefing"]},{"title":"MỐC GIỜ · F/C BAG","kind":"time","keys":["f551_inFCRemark","f551_inFCPlannedBefore","f551_inFCPlannedAfter","f551_inFCActualBefore","f551_inFCActualAfter"]},{"title":"MỐC GIỜ · Y BAG","kind":"time","keys":["f551_inYRemark","f551_inYPlannedBefore","f551_inYPlannedAfter","f551_inYActualBefore","f551_inYActualAfter"]},{"title":"MỐC GIỜ · CARGO ĐẾN","kind":"time","keys":["f551_inCargoRemark","f551_inCargoPlannedBefore","f551_inCargoPlannedAfter","f551_inCargoActualBefore","f551_inCargoActualAfter"]},{"title":"MỐC GIỜ · CARGO / MAIL ĐI","kind":"time","keys":["f551_outCargoMailSideRemark","f551_outCargoMailSidePlannedBefore","f551_outCargoMailSidePlannedAfter","f551_outCargoMailSideActualBefore","f551_outCargoMailSideActualAfter"]},{"title":"MỐC GIỜ · CARGO ULD ĐI","kind":"time","keys":["f551_outCargoULDRemark","f551_outCargoULDPlannedBefore","f551_outCargoULDPlannedAfter","f551_outCargoULDActualBefore","f551_outCargoULDActualAfter"]},{"title":"MỐC GIỜ · BAG ULD ĐI","kind":"time","keys":["f551_outBagULDRemark","f551_outBagULDPlannedBefore","f551_outBagULDPlannedAfter","f551_outBagULDActualBefore","f551_outBagULDActualAfter"]},{"title":"XÁC NHẬN / ĐÓNG HẦM","kind":"time","keys":["f551_confirmPlannerPlanned","f551_confirmPlannerActual","f551_confirmPlannerRemark","f551_confirmBagSectionPlanned","f551_confirmBagSectionActual","f551_confirmBagSectionRemark","f551_cargoDoorsClosedPlanned","f551_cargoDoorsClosedActual","f551_cargoDoorsClosedRemark"]},{"title":"NHÂN LỰC / TRANG THIẾT BỊ","kind":"grid","keys":["f551_driver1","f551_driver2","f551_porter1","f551_porter2","f551_step1","f551_step2","f551_belt1","f551_belt2","f551_tractor1","f551_tractor2","f551_loader1","f551_loader2"]},{"title":"KIỂM TRA AN TOÀN / PHỤC VỤ","kind":"check","keys":["f551_fodArr","f551_fodDep","f551_walk","f551_safetyArr","f551_safetyDep","f551_comptCheck","f551_sequenceArr","f551_sequenceDep","f551_uldArr","f551_uldDep","f551_aCabinDoors","f551_aPanels","f551_aFuselage","f551_bDoorSeal","f551_bFloor","f551_bBallMats","f551_bNets","f551_lirLatest","f551_notocCrew","f551_restraints","f551_postDep"]},{"title":"CHẬM CHUYẾN / GHI CHÚ","kind":"grid","keys":["f551_cargoYes","f551_cargoNo","f551_cargoNA","f551_reasonSpaceout","f551_reasonOverloaded","f551_reasonOthers","f551_reasonText","f551_handlingNotes","f551_airlineComment"]},{"title":"OFFLOAD · LẦN 1","kind":"grid","keys":["f551_offDest1","f551_offPcs1","f551_offTag1","f551_offNotified1","f551_offUld1","f551_offCompleted1","f551_offReloadTime1","f551_offReloadPos1"]},{"title":"OFFLOAD · LẦN 2","kind":"grid","keys":["f551_offDest2","f551_offPcs2","f551_offTag2","f551_offNotified2","f551_offUld2","f551_offCompleted2","f551_offReloadTime2","f551_offReloadPos2"]},{"title":"OFFLOAD · LẦN 3","kind":"grid","keys":["f551_offDest3","f551_offPcs3","f551_offTag3","f551_offNotified3","f551_offUld3","f551_offCompleted3","f551_offReloadTime3","f551_offReloadPos3"]},{"title":"OFFLOAD · LẦN 4","kind":"grid","keys":["f551_offDest4","f551_offPcs4","f551_offTag4","f551_offNotified4","f551_offUld4","f551_offCompleted4","f551_offReloadTime4","f551_offReloadPos4"]},{"title":"OFFLOAD · LẦN 5","kind":"grid","keys":["f551_offDest5","f551_offPcs5","f551_offTag5","f551_offNotified5","f551_offUld5","f551_offCompleted5","f551_offReloadTime5","f551_offReloadPos5"]},{"title":"XÁC NHẬN / CHỮ KÝ","kind":"grid","keys":["f551_rampSupervisorSig","f551_engineerSig","f551_loadingStaffSig","f551_engineerName","f551_loadingStaffName"]}],"bbbt":[{"title":"THÔNG TIN BIÊN BẢN","kind":"grid","keys":["bbbtFlight","bbbtRegn","bbbtAcType","bbbtDateText","bbbtRoute","bbbtReportAt","bbbtSerial"]},{"title":"VỊ TRÍ PHÁT HIỆN","kind":"check","keys":["bbbtFoundSorting","bbbtFoundParking","bbbtFoundOther","bbbtFoundOtherText"]},{"title":"NGƯỜI LIÊN QUAN · 1","kind":"grid","keys":["bbbtPerson1","bbbtDuty1"]},{"title":"NGƯỜI LIÊN QUAN · 2","kind":"grid","keys":["bbbtPerson2","bbbtDuty2"]},{"title":"NGƯỜI LIÊN QUAN · 3","kind":"grid","keys":["bbbtPerson3","bbbtDuty3"]},{"title":"ĐỐI TƯỢNG / TÌNH TRẠNG","kind":"check","keys":["bbbtBaggage","bbbtCargo","bbbtMail","bbbtULD","bbbtBrokenHandle","bbbtMissingWheel","bbbtDented","bbbtWet","bbbtTorn","bbbtScratched","bbbtLeaking","bbbtDamageOther","bbbtDetail","bbbtDamageOtherText"]},{"title":"THỜI ĐIỂM PHÁT HIỆN","kind":"check","keys":["bbbtFoundOffload","bbbtFoundLoading","bbbtFoundUnidentified","bbbtFoundWhileOther","bbbtFoundWhileOtherText"]},{"title":"XỬ LÝ","kind":"check","keys":["bbbtReportRep","bbbtTakePicture","bbbtTape","bbbtHandover","bbbtHandlingOther","bbbtHandlingOtherText","bbbtComment"]},{"title":"XÁC NHẬN / CHỮ KÝ","kind":"grid","keys":["bbbtSigAirline","bbbtSigAgent1","bbbtSigAgent2"]},{"title":"TRƯỜNG BỔ SUNG · ĐỐI CHIẾU MẪU","kind":"grid","keys":["field45","field47"]},{"title":"ẢNH MINH CHỨNG","kind":"grid","keys":["bbbtPhoto1","bbbtPhoto2","bbbtPhoto3","bbbtPhoto4","bbbtPhoto5","bbbtPhoto6","bbbtPhoto7","bbbtPhoto8","bbbtPhoto9","bbbtPhoto10","bbbtPhoto11","bbbtPhoto12"]}],"fsags54":[{"title":"THÔNG TIN CHUYẾN","kind":"grid","keys":["FSAGS54_flightDate","FSAGS54_sector","FSAGS54_acType","FSAGS54_acReg"]},{"title":"CHECKLIST · CHUẨN BỊ","kind":"check","keys":["FSAGS54_check_01","FSAGS54_check_02","FSAGS54_check_03","FSAGS54_check_04","FSAGS54_check_05","FSAGS54_check_06","FSAGS54_check_07","FSAGS54_check_08","FSAGS54_check_09","FSAGS54_check_10"]},{"title":"CHECKLIST · LẬP / KIỂM TRA LIR","kind":"check","keys":["FSAGS54_check_11","FSAGS54_check_12","FSAGS54_check_13","FSAGS54_check_14","FSAGS54_check_15","FSAGS54_check_16","FSAGS54_check_17","FSAGS54_check_18","FSAGS54_check_19","FSAGS54_check_20"]},{"title":"CHECKLIST · FINAL / LOADSHEET","kind":"check","keys":["FSAGS54_check_21","FSAGS54_check_22","FSAGS54_check_23","FSAGS54_check_24","FSAGS54_check_25","FSAGS54_check_26","FSAGS54_check_27","FSAGS54_check_28","FSAGS54_check_29","FSAGS54_check_30"]},{"title":"CHECKLIST · SAU CHUYẾN","kind":"check","keys":["FSAGS54_check_31","FSAGS54_check_32","FSAGS54_check_33","FSAGS54_check_34","FSAGS54_check_35","FSAGS54_check_36"]},{"title":"XÁC NHẬN / CHỮ KÝ","kind":"grid","keys":["FSAGS54_sig1","FSAGS54_sig2","FSAGS54_name1","FSAGS54_name2"]}],"fsags94":[{"title":"THÔNG TIN CHUYẾN","kind":"grid","keys":["clc94_flightDate","clc94_sector","clc94_acType","clc94_acReg"]},{"title":"CHECKLIST · CHUẨN BỊ","kind":"check","keys":["clc94_check_01","clc94_check_02","clc94_check_03","clc94_check_04","clc94_check_05"]},{"title":"CHECKLIST · LẬP / KIỂM TRA LIR","kind":"check","keys":["clc94_check_06","clc94_check_07","clc94_check_08","clc94_check_09","clc94_check_10"]},{"title":"CHECKLIST · FINAL / LOADSHEET","kind":"check","keys":["clc94_check_11","clc94_check_12","clc94_check_13","clc94_check_14","clc94_check_15","clc94_check_16","clc94_check_17","clc94_check_18"]},{"title":"CHECKLIST · SAU CHUYẾN","kind":"check","keys":["clc94_check_19","clc94_check_20","clc94_check_21"]},{"title":"XÁC NHẬN / CHỮ KÝ","kind":"grid","keys":["clc94_checkedBy","clc94_checkedBySig"]},{"title":"TRƯỜNG BỔ SUNG · ĐỐI CHIẾU MẪU","kind":"grid","keys":["clc94_remarks"]}],"tvj_gof_035":[{"title":"THÔNG TIN CHUYẾN","kind":"grid","keys":["flightNumber","acRegistration","station","date","routing","acTypeA320","acTypeA321","acTypeB7378","parkingPosition","sta","eta","ata","std","etd","atd"]},{"title":"ARRIVAL FLIGHT","kind":"grid","keys":["arrCoordinatorStandby","totalPaxLdm","arrBaggagePcs","arrBaggageKgs","arrBaggageLoadedIn","arrCargoPcs","arrCargoKgs","arrCargoLoadedIn"]},{"title":"DEPARTURE FLIGHT · FINAL CARGO / NOTOC","kind":"grid","keys":["depCoordinatorStandby","finalCargoPcs","finalCargoKgs","notocYes","notocNo","wheelchairBattery","dangerousGoodsCargo","flightCrewArrive"]},{"title":"BAGGAGE UNLOADING","kind":"grid","keys":["baggageUnloadStart","baggageUnloadFinish","baggageUnloadFirstCart","baggageUnloadFirstTractor","baggageUnloadLastCart","baggageUnloadLastTractor","baggageUnloadCartNo"]},{"title":"BAGGAGE LOADING","kind":"grid","keys":["baggageLoadStart","baggageLoadFinish","baggageLoadFirstCart","baggageLoadFirstTractor","baggageLoadLastCart","baggageLoadLastTractor","baggageLoadCartNo"]},{"title":"CARGO UNLOADING","kind":"grid","keys":["cargoUnloadStart","cargoUnloadFinish","cargoUnloadFirstCart","cargoUnloadFirstTractor","cargoUnloadLastCart","cargoUnloadLastTractor","cargoUnloadCartNo"]},{"title":"CARGO LOADING","kind":"grid","keys":["cargoLoadStart","cargoLoadFinish","cargoLoadFirstCart","cargoLoadFirstTractor","cargoLoadLastCart","cargoLoadLastTractor","cargoLoadCartNo","cargoDocumentsReceived"]},{"title":"EQUIPMENT / MANPOWER","kind":"grid","keys":["loaderRampStaffTotal","loaderRampStaffTime","conveyorStandbyTotal","conveyorStandbyTime","passengerStepStandbyTotal","passengerStepStandbyTime"]},{"title":"FINAL FIGURE · PASSENGER / BAGGAGE","kind":"grid","keys":["finalTotalPax","checkinClosed","finalAdult","finalChild","finalInfant","zone0A","zone0B","zone0C","psaBaggagePcs","psaBaggageKgs","actualLoadedBaggagePcs"]},{"title":"IRREGULARITIES / DELAY / DAMAGE REPORT","kind":"grid","keys":["irregularityReport"]},{"title":"OFFLOADED · PASSENGER / BAGGAGE","kind":"grid","keys":["offloadStandbyTime","offloadConfirmTime","offloadTotalPax","offloadBagPcs","offloadBagKgs","offloadBagTags","offloadTractorNo","offloadDeliveryTime"]},{"title":"A/C COMPARTMENT VISUAL INSPECTION","kind":"check","keys":["fwdCompartmentChecked","fwdCompartmentTime","fwdDividerNet","fwdDividerNetTime","fwdAllRestraints","fwdAllRestraintsTime","fwdPlacard","fwdPlacardTime","aftCompartmentChecked","aftCompartmentTime","aftDividerNet","aftDividerNetTime","aftAllRestraints","aftAllRestraintsTime","aftPlacard","aftPlacardTime","loadingWithinLimit","loadingWithinLimitTime","noDamageFound","noDamageFoundTime","damageFound","damageFoundTime"]},{"title":"LIR / GROUND SERVICES","kind":"grid","keys":["lirPresent","lirComplete","refuelingStart","refuelingComplete","boardingComplete","cabinDoorClosed","cargoCompartmentClosed","pushbackTruckStandby","potableWaterStart","potableWaterComplete","lavatoryStart","lavatoryComplete","brakeCoolingStart","brakeCoolingComplete","gpuStart","gpuComplete","asuStart","asuComplete","acuStart","acuComplete"]},{"title":"⚠ CẦN ĐỐI CHIẾU · FOD / NAME / STAFF ID","kind":"grid","keys":["fodInspectionChecked","fodInspectionTime","Name","STAFF_ID"]}]};
 const ULD_PHOTO_FORMS=new Set(['fsags421','fsags423','fsags551']);
 const ULD_PHOTOS=Array.from({length:12},(_,i)=>'uldPhoto'+(i+1));
 const ULD_PHOTO_PAGE={id:'uld-photos',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4//8/AAX+Av4N70a4AAAAAElFTkSuQmCC',width:1241,height:1755,optional:true};
 function withUldPhotoPage(f){
  if(!ULD_PHOTO_FORMS.has(f.id))return f;
  const photos=ULD_PHOTOS.map((key,i)=>({key,label:'Mạc ULD '+(i+1),type:'photo',pageId:ULD_PHOTO_PAGE.id,fontSize:16}));
  return {...f,pages:[...f.pages,ULD_PHOTO_PAGE],fields:[...f.fields,...photos]};
 }
 const FORMS=(root.SagsEreportFormsV371||[]).map(withUldPhotoPage), HISTORICAL_FORMS=[...FORMS,...(root.SagsEreportRetiredFormsV388||[])], schema='sags-manager-day-v1';
 const $=id=>document.getElementById(id); let offlineContext=null; const standalone=!!root.SagsEreportOfflineOnly,ctx=()=>standalone?offlineContext:root.SagsWorkspaceV300?.ereportContext?.();
 const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
 const localDay=()=>{const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=k=>p.find(x=>x.type===k).value;return v('year')+'-'+v('month')+'-'+v('day')};
 const prev=()=>{const d=new Date(localDay()+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10)};
 const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
 const tables=['ops_flights','ops_gse_capacity','ops_staff_capacity','ops_controls','ops_day_status','ops_daily_totals','ops_airline_totals','ops_forecast_snapshots','ops_doorclose_times','ops_schedule_uploads','ops_report_notes','ops_gse_issues','ops_warehouse_cargo_plan','ops_shift_transport','ops_shift_transport_v2','ops_shift_transport_rows','ops_unit_forecasts','ops_unit_quick_reports','ops_shuttle_delete_audit','ops_service_contracts','ops_report_history','ops_shuttle_zalo_delivery','ops_shuttle_reason_audit','ops_shift_report_history','ops_ereport_revisions','ops_staff_norms','ops_minimum_service_norms'];
 const labels={ops_flights:'Lịch bay',ops_ereport_revisions:'E-REPORT – lịch sử biểu mẫu',ops_shift_report_history:'Báo cáo nhanh ca trực',ops_unit_forecasts:'Dự báo từng phòng',ops_report_history:'Lịch sử báo cáo BTGĐ',ops_shift_transport_v2:'Xe giao ca',ops_schedule_uploads:'Lịch bay nguồn',ops_forecast_snapshots:'Các phiên bản dự báo'};
 let draftWrites=Promise.resolve(),saveSequence=0,saveState={key:'',phase:'idle',at:''},pendingDraft=null,activePopup=null,resumePending=null,storageDurable=null;let quickRaw={};let rosterQuery='',rosterListOpen=false;let flightSource='roster',rosterPending=false,showAllRoster=false;let owner='',mode='forms',day='',archiveDay='',flightId='',formId='fsags421',docId='',rev=0,fields={},dirty=false,busy=false,flights=[],docs=[],archive=null,serial=0,timer=null,syncing=false,lastStatus='',lastBad=false,entered=false,expanded=false,quickOpen=false,completedAt=null,exportedAt=null;
 const formAllowed=c=>!!c&&(typeof c.canEreport==='boolean'?c.canEreport:['ADMIN','DH'].includes(c.role));
 const storageAllowed=c=>!!c&&(standalone?formAllowed(c):typeof c.canStorage==='boolean'?c.canStorage:['ADMIN','DH'].includes(c.role));
 const storageView=()=>!standalone&&$('v300Page')?.dataset.v370Mode==='data-storage';
 function authorized(c=ctx()){return storageView()?storageAllowed(c):formAllowed(c)}
 function guard(){const c=ctx();if(!authorized(c)||c.userId!==owner)throw Error('Phiên đăng nhập đã thay đổi.');return c}
 function msg(s,bad=false){lastStatus=s;lastBad=bad;const n=$('er371Msg');if(n){n.textContent=s;n.dataset.bad=String(bad);n.style.color=bad?'#b42318':'#166534'}}
 function button(t,fn,parent){const b=el('button',t);b.type='button';b.onclick=async()=>{if(busy)return;try{await fn()}catch(e){msg(e.message||String(e),true)}};parent.append(b);return b}
 const ER_ACTION_ICONS={complete:'<path d="M5 12l4 4L19 6"/>',"qr":'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h4m-7 4h3v-4m4-3v7"/>',"scan":'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M4 12h16"/>',"history":'<path d="M3 12a9 9 0 1 1 2.6 6.4M3 4v8h8m1-5v5l3 2"/>',"bbbt":"<rect x=\"5\" y=\"5\" width=\"14\" height=\"17\" rx=\"2\"/><rect x=\"9\" y=\"2\" width=\"6\" height=\"5\" rx=\"1\"/><path d=\"m8 12 2 2 5-5M8 18h8\"/>","quick":"<path d=\"m13 2-9 12h7l-1 8 10-12h-7l1-8Z\"/>","signature":"<path d=\"m4 17 12-12 3 3-12 12H4v-3ZM13 8l3 3M4 23h16\"/>","pdf":"<path d=\"M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9l-6-7Zm0 0v7h6M8 15h8m-8 3h5\"/>","more":"<circle cx=\"5\" cy=\"12\" r=\"1\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/>","expand":"<path d=\"M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5\"/>","collapse":"<path d=\"M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5\"/>","marks":"<path d=\"m3 7 3 3 5-6M14 7h7M3 17h7m-6 4 5-8m5 4h7\"/>","download":"<path d=\"M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4\"/>","save":"<path d=\"M5 3h12l4 4v14H3V3h2Zm2 0v7h10V3M7 21v-7h10v7\"/>","done":"<path d=\"m5 12 4 4L19 6\"/>","settings":"<path d=\"M3 6h18M3 12h18M3 18h18\"/><circle cx=\"8\" cy=\"6\" r=\"2\" fill=\"currentColor\"/><circle cx=\"16\" cy=\"12\" r=\"2\" fill=\"currentColor\"/><circle cx=\"10\" cy=\"18\" r=\"2\" fill=\"currentColor\"/>"};
 function actionIcon(b,key){const name=b.textContent.trim();b.dataset.erAction=key;const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.innerHTML=ER_ACTION_ICONS[key]||ER_ACTION_ICONS.more;b.classList.add('er-action-icon');b.prepend(svg);if(name)b.setAttribute('aria-label',name);return b}
 function field(parent,label,node){const l=el('label',label);node.setAttribute('aria-label',label);l.append(node);parent.append(l);return node}
 function input(type,val){const n=el('input');n.type=type;n.value=val||'';return n}
 // Uppercase actual entered values (including Vietnamese accents), not just their CSS display.
 // Wait for IME completion and preserve the caret; never touch binary fields.
 function upperField(def,value){if(typeof value==='string'&&/^bbbtDuty[123]$/.test(def?.key||'')){const k=value.trim().toLocaleUpperCase('vi-VN');if(k==='CO-ORDINATOR')return 'Co-ordinator';if(k==='LOADING SUPERVISOR')return 'Loading Supervisor'}return typeof value==='string'&&!['signature','photo','checkbox'].includes(def?.type)?value.toLocaleUpperCase('vi-VN'):value}
 function bindUppercase(n,def=null){
  n.autocapitalize='characters';
  let composing=false;
  const normalize=()=>{const raw=n.value,next=upperField(def,raw);if(next===raw)return;const start=n.selectionStart,end=n.selectionEnd,direction=n.selectionDirection;n.value=next;if(start!==null&&end!==null)try{n.setSelectionRange(upperField(null,raw.slice(0,start)).length,upperField(null,raw.slice(0,end)).length,direction||'none')}catch{}};
  n.addEventListener('compositionstart',()=>{composing=true});
  n.addEventListener('input',e=>{if(composing||e.isComposing){e.stopImmediatePropagation();return}normalize()},true);
  n.addEventListener('compositionend',()=>{composing=false;normalize();n.dispatchEvent(new Event('input',{bubbles:true}))});
  return n
 }
 function select(items,val){const n=el('select');for(const [v,t] of items){const o=el('option',t);o.value=v;n.append(o)}n.value=val;return n}
 function row(parent){const n=el('div',null,'er371-row');parent.append(n);return n}
 function permittedForm(k){
  if(k!=='fsags54'&&k!=='fsags94')return true;
  const c=ctx();return !!c?.userId&&formAllowed(c)&&(standalone?c.canCbtt===true:typeof managerCbttUid!=='undefined'?managerCbttUid===c.userId:c.canCbtt===true)
 }
 function requireForm(k){if(!permittedForm(k))throw Error('Mẫu 54 và 94 cần quyền CBTT.')}
 async function clearCbtt(uid){const key=localKey('offline-profile'),p=await localRecord(key);if(p?.userId===uid&&p.canCbtt)await localRecord(key,{...p,canCbtt:false})}
 function form(){requireForm(formId);return FORMS.find(f=>f.id===formId)}
 let fieldReturn=null,moreOpen=false;
 function resetDoc(){handViewLock=null;handViewSelection=null;rosterPending=false;moreOpen=false;quickRaw={};fieldReturn=null;activePopup=null;docId='';rev=0;fields={};dirty=false;expanded=false;quickOpen=false;completedAt=null;exportedAt=null}
 function discard(){if(handViewing())return true;if(pendingDraft?.key===draftIdentity()&&saveState.phase==='error'){msg('Chưa lưu được bản nháp. Bấm Thử lưu lại hoặc LƯU NHÁP trước khi rời biểu mẫu.',true);return false}return !dirty||confirm('Rời biểu mẫu? Bản tự lưu trên máy vẫn được giữ; bấm LƯU NHÁP để tạo phiên bản chính thức.')}
 async function changeMode(next){if(!discard())return;await flushDraft();resetDoc();flightId='';serial++;mode=next;render();if(next==='forms')await loadCachedFlights()}

 const localDBName='sags-manager-ereport-local-v1';
 const localKey=(...parts)=>JSON.stringify(parts);
 function localDB(){return new Promise((resolve,reject)=>{const q=indexedDB.open(localDBName,1);q.onupgradeneeded=()=>q.result.createObjectStore('records');q.onerror=()=>reject(q.error||Error('Không mở được bộ nhớ máy.'));q.onblocked=()=>reject(Error('Bộ nhớ máy đang bị khóa bởi cửa sổ khác.'));q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();resolve(q.result)}})}
 async function localRecord(key,value){const write=arguments.length===2,db=await localDB();try{return await new Promise((resolve,reject)=>{const t=db.transaction('records',write?'readwrite':'readonly'),store=t.objectStore('records'),q=write?store.put(value,key):store.get(key);if(write&&value!=null)lanMark(store,key);let result;q.onsuccess=()=>{result=q.result};t.oncomplete=()=>resolve(result);t.onabort=t.onerror=()=>reject(t.error||q.error||Error('Không lưu được bộ nhớ máy.'))})}finally{db.close()}}
 async function appendRevision(key,record,expected,workingKey){const db=await localDB();try{return await new Promise((resolve,reject)=>{const t=db.transaction('records','readwrite'),store=t.objectStore('records'),parts=JSON.parse(key),lock=store.get(handLock(parts[1],parts[2],parts[3]));let reason,rows;lock.onsuccess=()=>{if(lock.result){reason=Error('Hồ sơ đã khóa giao ca.');t.abort();return}const purged=store.get(purgeDocKey(parts[1],record.document_id));purged.onsuccess=()=>{if(purged.result){reason=Error('Biểu mẫu đã được dọn trên máy. Mở hồ sơ mới.');t.abort();return}const q=store.get(key);q.onsuccess=()=>{rows=Array.isArray(q.result)?q.result:[];const latest=Math.max(0,...rows.filter(x=>x.document_id===record.document_id).map(x=>x.revision));if(latest!==expected){reason=Error('Đang xem bản cũ. Mở bản mới nhất trước khi sửa.');t.abort();return}rows=[record,...rows];store.put(rows,key);lanMark(store,key);if(workingKey){const w=store.get(workingKey);w.onsuccess=()=>{if(w.result?.document_id===record.document_id&&w.result.revision===expected)store.put(null,workingKey)}}}}};t.oncomplete=()=>resolve(rows);t.onabort=t.onerror=()=>reject(reason||t.error||Error('Không lưu được biểu mẫu vào máy.'))})}finally{db.close()}}
 const purgeDocKey=(uid,id)=>localKey('purged-form',uid,id);
 const purgeDocIds=(kind,value)=>kind==='docs'?(Array.isArray(value)?value.map(x=>x?.document_id).filter(Boolean):[]):kind==='working'?(value?.document_id?[value.document_id]:[]):[];
 const purgeKind=k=>['docs','working','recovery-points','last-session'].includes(k[0])||k[0]==='lan-pending'&&(()=>{try{return ['docs','working'].includes(JSON.parse(k[2])[0])}catch{return false}})();
 async function cleanupPlan(uid,remove=false,expected=null){
  const db=await localDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('records',remove?'readwrite':'readonly'),st=tx.objectStore('records'),q=st.openCursor(),ids=new Set(),keys=[],locked=new Set();let reason,bytes=0,records=0,result;
   q.onsuccess=()=>{const r=q.result;if(r){let k;try{k=JSON.parse(r.key)}catch{}if(Array.isArray(k)&&k[1]===uid){if(k[0]==='handover-lock'&&r.value!=null&&r.value.state!=='RECEIVED')locked.add(k[2]+'|'+k[3]);if(purgeKind(k)&&permittedForm(k[4]||k.formId)&&permittedForm(r.value?.formId)&&!(k[0]==='lan-pending'&&!permittedForm(JSON.parse(k[2])[4]))){keys.push(r.key);if(r.value!=null&&['docs','working','recovery-points'].includes(k[0])){bytes+=new Blob([JSON.stringify(r.value)]).size;records++;for(const id of purgeDocIds(k[0],r.value))ids.add(id);if(k[0]==='recovery-points'&&k[5])ids.add(k[5])}}}r.continue();return}
    result={forms:ids.size,records,bytes,locked:locked.size};if(remove){if(!formAllowed(ctx())||ctx()?.userId!==uid){reason=Error('Tài khoản đã thay đổi.');tx.abort();return}if(locked.size){reason=Error('Còn hồ sơ đang khóa giao ca. Kiểm tra trạng thái bàn giao trước khi dọn.');tx.abort();return}if(expected&&(result.forms!==expected.forms||result.records!==expected.records||result.bytes!==expected.bytes)){reason=Error('Dữ liệu đã thay đổi. Mở lại chức năng dọn để kiểm tra.');tx.abort();return}for(const k of keys)st.delete(k);for(const id of ids)st.put(true,purgeDocKey(uid,id));st.put(true,localKey('lan-purge-paused',uid))}};
   tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(reason||tx.error||Error('Không dọn được biểu mẫu trên máy.'))})}finally{db.close()}
 }
 async function saveBeforeCleanup(uid){await flushDraft();if(ctx()?.userId!==uid)throw Error('Phiên đã thay đổi.');const records=(await localHistory(uid)).filter(([,v])=>v!=null);const data={schema:BACKUP_SCHEMA,owner_uid:uid,exported_at:new Date().toISOString(),reason:'BEFORE_CLEANUP',records};validateLocalBackup(data,uid);const file=new File([JSON.stringify(data)],'EREPORT_SAO_LUU_'+Date.now()+'.json',{type:'application/json'});if(file.size>BACKUP_LIMIT)throw Error('File sao lưu vượt 100 MB. Dữ liệu vẫn còn nguyên.');archiveDownload(file)}
 async function openCleanup(){const c=guard(),uid=c.userId;if(!formAllowed(c)||busy||document.querySelector('.er550-cleanup[open]'))return;await flushDraft();const plan=await cleanupPlan(uid);if(guard().userId!==uid)throw Error('Phiên đã thay đổi.');const dlg=el('dialog',null,'er371-dialog er550-cleanup');document.body.append(dlg);dlg.append(el('h3','DỌN DỮ LIỆU BIỂU MẪU'),el('p',plan.forms+' biểu mẫu · '+plan.records+' bản ghi · khoảng '+(plan.bytes/1048576).toFixed(2)+' MB'),el('p','Xóa bản nháp, lịch sử, ảnh và điểm khôi phục của tài khoản đang mở trên máy này. Giữ ROSTER, chữ ký, dải/bộ đếm SERI, tài khoản, tài nguyên offline và file đã tải ra ngoài. Không xóa dữ liệu máy khác hoặc Supabase.'),el('p','Sao lưu JSON trước, kiểm tra file đã tải. Tự động nhận lại dữ liệu LAN sẽ tạm dừng sau khi dọn; chỉ bật lại khi chủ động chọn thư mục LAN.'));if(plan.locked)dlg.append(el('p','Còn '+plan.locked+' chuyến đang khóa giao ca. Kiểm tra trạng thái bàn giao trước khi xóa.'));const status=el('p','');dlg.append(status);button('SAO LƯU JSON TRƯỚC KHI XÓA',async()=>{await saveBeforeCleanup(uid);status.textContent='Đã yêu cầu tải JSON. Kiểm tra file trong thư mục Tải xuống.'},dlg);const token=field(dlg,'Nhập XÓA để xác nhận',input('text',''));token.autocomplete='off';const destroy=button('XÓA TOÀN BỘ BIỂU MẪU',async()=>{if(token.value.trim().toLocaleUpperCase('vi-VN')!=='XÓA'||!plan.forms&& !plan.records||plan.locked)return;if(!confirm('Xóa toàn bộ '+plan.forms+' biểu mẫu của tài khoản này trên máy? Không thể hoàn tác nếu chưa sao lưu.'))return;if(busy||guard().userId!==uid)throw Error('Phiên đã thay đổi hoặc đang lưu.');busy=true;try{await flushDraft();lanGeneration++;const result=await cleanupPlan(uid,true,plan);serial++;pendingDraft=null;resumePending=null;lastArchive=null;decodedSignatures.clear();stopSharedPages();resetDoc();flightId='';flightSource='roster';mode='forms';docs=[];saveState={key:'',phase:'idle',at:''};dlg.close();render();await loadCachedFlights(false);msg('Đã xóa '+result.forms+' biểu mẫu trên máy. SERI và ROSTER giữ nguyên.')}finally{busy=false}},dlg);destroy.style.color='#b42318';destroy.disabled=true;token.oninput=()=>{destroy.disabled=token.value.trim().toLocaleUpperCase('vi-VN')!=='XÓA'||(!plan.forms&&!plan.records)||!!plan.locked};button('Đóng',()=>dlg.close(),dlg);dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal()}
 async function localHistory(userId){
 const db=await localDB(),records=[];try{await new Promise((resolve,reject)=>{const tx=db.transaction('records','readonly'),q=tx.objectStore('records').openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return;let k;try{k=JSON.parse(c.key)}catch{}if(Array.isArray(k)&&k[1]===userId&&['docs','working','flights'].includes(k[0])&&permittedForm(k[4]))records.push([k,c.value]);c.continue()};tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||Error('Không đọc được hồ sơ trên máy.'))})}finally{db.close()}
 return records
 }

 async function rosterRecords(uid,dates){
  const db=await localDB(),out=[];try{await new Promise((resolve,reject)=>{
   const tx=db.transaction('records','readonly'),st=tx.objectStore('records');
   for(const d of [...new Set(dates)])for(const kind of ['docs','working']){const prefix=JSON.stringify([kind,uid,d]).slice(0,-1)+',',q=st.openCursor(IDBKeyRange.bound(prefix,prefix+'\uffff'));q.onsuccess=()=>{const x=q.result;if(!x)return;if(x.value!=null)out.push([JSON.parse(x.key),x.value]);x.continue()}}
   tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error||Error('Không đọc được tiến độ biểu mẫu.'))
  });return out}finally{db.close()}
 }
 const LAN_SCHEMA='sags-manager-lan-record-v1',LAN_PREFIX='SAGS-LAN-',lanFolderKey=uid=>localKey('lan-folder',uid);
 let lanRunning=false,lanTimer=null,lanStatus='',lanGeneration=0;
 const lanAllowed=uid=>{const c=ctx();return c?.userId===uid&&(formAllowed(c)||storageAllowed(c))};
 function lanGuard(uid){if(!lanAllowed(uid))throw Error('Tài khoản đã thay đổi.')}
 function lanMark(store,key){let k;try{k=JSON.parse(key)}catch{return}if(Array.isArray(k)&&['docs','working','flights'].includes(k[0]))store.put({key,token:crypto.randomUUID()},localKey('lan-pending',k[1],key))}
 function lanNotice(s){lanStatus=s;for(const n of document.querySelectorAll('.er-lan-status'))n.textContent=s}
 async function lanEntries(kind,uid){const db=await localDB(),out=[];try{await new Promise((resolve,reject)=>{const tx=db.transaction('records','readonly'),q=tx.objectStore('records').openKeyCursor();q.onsuccess=()=>{const c=q.result;if(!c)return;let k;try{k=JSON.parse(c.key)}catch{}if(Array.isArray(k)&&k[0]===kind&&k[1]===uid&&(kind!=='lan-pending'||permittedForm(JSON.parse(k[2])[4])))out.push(k);c.continue()};tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error)})}finally{db.close()}return out}
 async function lanHash(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')}
 async function lanSeed(uid){lanGuard(uid);const db=await localDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction('records','readwrite'),st=tx.objectStore('records'),q=st.openKeyCursor();q.onsuccess=()=>{const c=q.result;if(!c)return;let k;try{k=JSON.parse(c.key)}catch{}if(Array.isArray(k)&&k[1]===uid&&['docs','working','flights'].includes(k[0]))lanMark(st,c.key);c.continue()};tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error)})}finally{db.close()}}
 function lanSame(a,b){return JSON.stringify(a)===JSON.stringify(b)}
 function lanMerge(kind,old,incoming){
  if(incoming==null)return {value:old,conflict:false};
  if(old==null)return {value:incoming,conflict:false};
  if(lanSame(old,incoming))return {value:old,conflict:false};
  if(kind==='docs'){const rows=old.slice(),by=new Map(rows.map(x=>[x.document_id+'|'+x.revision,x])),forked=new Set();for(const r of incoming){const prior=by.get(r.document_id+'|'+r.revision);if(prior&&!lanSame(prior,r))forked.add(r.document_id)}for(const r of incoming){const k=r.document_id+'|'+r.revision;if(!forked.has(r.document_id)&&!by.has(k)){rows.push(r);by.set(k,r)}}return {value:rows,conflict:forked.size>0}}
  if(kind==='flights'){const rows=old.flights.slice(),ids=new Map(rows.map(x=>[String(x.id),x]));let conflict=false;for(const r of incoming.flights){const key=String(r.id);if(!ids.has(key)){rows.push(r);ids.set(key,r)}else if(!lanSame(ids.get(key),r))conflict=true}return {value:{...old,flights:rows},conflict}}
  const {at:a,...left}=old,{at:b,...right}=incoming;
  return {value:old,conflict:!lanSame(left,right)}
 }
 function lanEditing(){return busy||!!pendingDraft||!!activePopup||(formsActive()&&!!docId)||!!document.querySelector('dialog[open]')}
 async function lanCommit(uid,name,key,value,raw){lanGuard(uid);const db=await localDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('records','readwrite'),st=tx.objectStore('records'),seen=localKey('lan-seen',uid,name);let conflict=false,added=false;const paused=st.get(localKey('lan-purge-paused',uid));paused.onsuccess=()=>{if(paused.result){tx.abort();return}const q=st.get(key);q.onsuccess=()=>{try{if(!lanAllowed(uid)||lanEditing()){tx.abort();return}const parts=JSON.parse(key),kind=parts[0],old=q.result;const lock=st.get(handLock(uid,parts[2],parts[3]));lock.onsuccess=()=>{if(lock.result){conflict=true;st.put({name,key,value,raw,at:new Date().toISOString()},localKey('lan-conflict',uid,name));st.put(true,seen);return}const finish=r=>{conflict=r.conflict;if(!lanSame(old,r.value)&&r.value!=null){st.put(r.value,key);for(const id of purgeDocIds(kind,r.value))st.delete(purgeDocKey(uid,id));added=true}if(conflict)st.put({name,key,value,raw,at:new Date().toISOString()},localKey('lan-conflict',uid,name));st.put(true,seen)};if(kind==='working'){parts[0]='docs';const docs=st.get(JSON.stringify(parts));docs.onsuccess=()=>{if(!lanAllowed(uid)||lanEditing()){tx.abort();return}const newer=(docs.result||[]).some(x=>x.document_id===value.document_id&&x.revision>value.revision);finish(newer?{value:old,conflict:false}:lanMerge(kind,old,value))}}else finish(lanMerge(kind,old,value))}}catch(e){tx.abort();reject(e)}}};tx.oncomplete=()=>resolve({added,conflict});tx.onabort=tx.onerror=()=>reject(tx.error||Error('Đồng bộ chưa ghi được dữ liệu'))})}finally{db.close()}}
 async function lanClear(uid,pendingKey,token,name){const db=await localDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction('records','readwrite'),st=tx.objectStore('records'),q=st.get(pendingKey);q.onsuccess=()=>{if(q.result?.token===token)st.delete(pendingKey);if(name)st.put(true,localKey('lan-seen',uid,name))};tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error)})}finally{db.close()}}
 async function tickLan(){const c=ctx(),uid=c?.userId;if(!uid||!lanAllowed(uid)||lanRunning)return;lanRunning=true;const generation=lanGeneration;try{if(await localRecord(localKey('lan-purge-paused',uid))){lanNotice('LAN tạm dừng sau khi dọn biểu mẫu. Chọn lại thư mục khi cần nhận dữ liệu.');return}const folder=await localRecord(lanFolderKey(uid));if(!folder){lanNotice('Chưa chọn thư mục LAN chung. Chọn một lần để tự đồng bộ.');return}if(await folder.queryPermission({mode:'readwrite'})!=='granted'){lanNotice('Chưa có quyền thư mục LAN. Dữ liệu vẫn lưu trên máy; cấp lại quyền để đồng bộ.');return}
  const deviceKey=localKey('lan-device',uid);let device=await localRecord(deviceKey);if(!device){device=crypto.randomUUID();await localRecord(deviceKey,device)}const scope=(await lanHash(uid)).slice(0,24),prefix=LAN_PREFIX+scope+'-';
  if(!await localRecord(localKey('lan-seeded',uid))){await lanSeed(uid);await localRecord(localKey('lan-seeded',uid),true)}
  const still=()=>{lanGuard(uid);if(generation!==lanGeneration)throw Error('Thư mục đồng bộ đã thay đổi')};
  const run=async()=>{let sent=0,received=0,errors=0;for(const k of (await lanEntries('lan-pending',uid)).slice(0,30)){still();const pk=JSON.stringify(k),p=await localRecord(pk);if(!p)continue;const value=await localRecord(p.key);if(value==null){await lanClear(uid,pk,p.token);continue}const recordKey=JSON.parse(p.key);if(!permittedForm(recordKey[4]))continue;const content=JSON.stringify({schema:LAN_SCHEMA,owner_uid:uid,device,key:recordKey,value});const name=prefix+device+'-'+await lanHash(content)+'.json';if(new Blob([content]).size>BACKUP_LIMIT)throw Error('Bản ghi LAN vượt 100 MB; giữ nguyên dữ liệu máy.');still();
    let file;try{file=await folder.getFileHandle(name)}catch(e){if(e.name!=='NotFoundError')throw e}if(file){if(await (await file.getFile()).text()!==content)throw Error('File LAN trùng tên nhưng khác nội dung. Không ghi đè.')}else{file=await folder.getFileHandle(name,{create:true});const wr=await file.createWritable();try{await wr.write(content);await wr.close()}catch(e){try{await wr.abort()}catch{}throw e}}await lanClear(uid,pk,p.token,name);sent++}
   if(!lanEditing()){const seen=new Set((await lanEntries('lan-seen',uid)).map(k=>k[2]));let attempted=0;for await(const [name,h] of folder.entries()){still();if(h.kind!=='file'||!name.startsWith(prefix)||!name.endsWith('.json')||seen.has(name))continue;if(attempted++>=30||lanEditing())break;try{const file=await h.getFile();if(file.size>BACKUP_LIMIT)throw Error('File quá lớn');const raw=await file.text(),p=JSON.parse(raw);if(p.schema!==LAN_SCHEMA||p.owner_uid!==uid||typeof p.device!=='string'||name!==prefix+p.device+'-'+await lanHash(raw)+'.json')throw Error('Sai cấu trúc hoặc hash');const validated=validateLocalBackup({schema:BACKUP_SCHEMA,owner_uid:uid,exported_at:new Date().toISOString(),records:[[p.key,p.value]]},uid);still();if(lanEditing())break;const result=await lanCommit(uid,name,validated[0][0],validated[0][1],raw);received+=+result.added}catch(e){errors++;continue}}}
   const pending=(await lanEntries('lan-pending',uid)).length,totalConflicts=(await lanEntries('lan-conflict',uid)).length;lanNotice('TỰ ĐỒNG BỘ LAN · '+folder.name+' · đã ghi '+sent+' / nhận '+received+' · chờ '+pending+' · xung đột '+totalConflicts+(errors?' · file chưa đọc được '+errors:'')+(lanEditing()?' · nhận dữ liệu sau khi rời biểu mẫu':'')+' · '+new Date().toLocaleTimeString('vi-VN'));
  };
  if(navigator.locks?.request)await navigator.locks.request('sags-lan-'+uid,{ifAvailable:true},lock=>lock?run():undefined);else await run()
 }catch(e){lanNotice('Chưa đồng bộ LAN: '+e.message+' · dữ liệu vẫn lưu trên máy.')}finally{lanRunning=false}}
 function startLan(){if(!lanTimer){lanTimer=setInterval(()=>void tickLan(),30000);root.addEventListener('focus',()=>void tickLan());root.addEventListener('online',()=>void tickLan())}void tickLan()}
 async function renderLan(host,uid){const area=el('section',null,'er395-trace');host.append(area);area.append(el('h3','TỰ ĐỒNG BỘ NHIỀU MÁY · LAN'),el('p','Chọn cùng thư mục LAN một lần. Chỉ đồng bộ cùng tài khoản; không ghi đè bản nháp, giữ file xung đột. Không dùng Supabase.'));const status=el('p',lanStatus||'Đang kiểm tra thư mục…','er-lan-status');status.setAttribute('role','status');area.append(status);
  button('CHỌN THƯ MỤC LAN CHUNG / CẤP QUYỀN',async()=>{lanGuard(uid);if(!root.showDirectoryPicker)throw Error('Trình duyệt không hỗ trợ thư mục LAN.');const h=await root.showDirectoryPicker({id:'sags-lan',mode:'readwrite'});lanGuard(uid);if(await h.requestPermission({mode:'readwrite'})!=='granted')throw Error('Chưa cấp quyền');lanGeneration++;await localRecord(lanFolderKey(uid),h);await localRecord(localKey('lan-purge-paused',uid),false);await lanSeed(uid);await localRecord(localKey('lan-seeded',uid),true);await tickLan();render()},area);
  button('XUẤT XUNG ĐỘT JSON',async()=>{lanGuard(uid);const values=[];for(const k of await lanEntries('lan-conflict',uid)){const v=await localRecord(JSON.stringify(k));if(v)values.push(v)}const blob=new Blob([JSON.stringify({schema:'sags-lan-conflicts-v1',owner_uid:uid,records:values},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='SAGS_LAN_XUNG_DOT_'+Date.now()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)},area);
  void tickLan()
 }

 const BACKUP_SCHEMA='sags-ereport-local-backup-v1',FULL_BACKUP_SCHEMA='sags-manager-full-backup-v1',BACKUP_LIMIT=100*1024*1024;
 const FULL_TABLES=["ops_flights","ops_gse_capacity","ops_staff_capacity","ops_controls","ops_day_status","ops_daily_totals","ops_airline_totals","ops_forecast_snapshots","ops_doorclose_times","ops_schedule_uploads","ops_report_notes","ops_gse_issues","ops_warehouse_cargo_plan","ops_shift_transport","ops_shift_transport_v2","ops_shift_transport_rows","ops_unit_forecasts","ops_unit_quick_reports","ops_shuttle_delete_audit","ops_service_contracts","ops_report_history","ops_shuttle_zalo_delivery","ops_shuttle_reason_audit","ops_shift_report_history","ops_ereport_revisions","ops_staff_norms","ops_minimum_service_norms","ops_daily_archive","ops_archive_settings"];
 let backupTimer=null,backupRunning=false,backupStatus='';
 const scheduleKey=uid=>localKey(standalone?'backup-schedule':'backup-full-schedule',uid),folderKey=uid=>localKey(standalone?'backup-folder':'backup-full-folder',uid);
 function dueSlot(time,now=new Date()){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now),p=k=>parts.find(x=>x.type===k).value;let d=p('year')+'-'+p('month')+'-'+p('day');if(p('hour')+':'+p('minute')<time){const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()-1);d=x.toISOString().slice(0,10)}return d+'T'+time}
 const validBackupTime=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
 const backupConfig=async uid=>await localRecord(scheduleKey(uid))||{enabled:false,time:'08:00',lastSlot:'',lastMessage:''};
 function backupNotice(t){backupStatus=t;for(const n of document.querySelectorAll('.er395-backup-status'))n.textContent=t;const uid=ctx()?.userId;if(uid)pendingKeys(uid).then(count=>{if(ctx()?.userId===uid)for(const n of document.querySelectorAll('.er404-pending'))n.textContent='File JSON chờ lưu bù: '+count.length+'. Khi có quyền ghi, hệ thống sẽ lưu bù; không tải xuống lặp lại.'}).catch(()=>{})}
 function backupContext(uid){const c=ctx();if(!storageAllowed(c)||c.userId!==uid)throw Error('Tài khoản đã thay đổi.');return c}

 // V4.4: the full export and legacy history selector may share the chosen
 // directory. An explicitly selected Downloads destination remains explicit.
 async function backupFolder(uid){const h=await localRecord(folderKey(uid));if(h!==undefined||standalone)return h||null;const legacy=await pref('folder:'+uid);if(legacy){backupContext(uid);await localRecord(folderKey(uid),legacy)}return legacy||null}
 const pendingKind=()=>standalone?'backup-pending-local':'backup-pending-full';
 const pendingKey=(uid,name)=>localKey(pendingKind(),uid,name);
 async function pendingKeys(uid){const db=await localDB(),keys=[];try{await new Promise((resolve,reject)=>{const tx=db.transaction('records','readonly'),q=tx.objectStore('records').openKeyCursor();q.onsuccess=()=>{const c=q.result;if(!c)return;try{const k=JSON.parse(c.key);if(k[0]===pendingKind()&&k[1]===uid)keys.push(c.key)}catch{}c.continue()};tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||Error('Không đọc được hàng đợi lưu file.'))});return keys}finally{db.close()}}
 async function removePending(key){const db=await localDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction('records','readwrite');tx.objectStore('records').delete(key);tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||Error('Không cập nhật được hàng đợi.'))})}finally{db.close()}}
 async function writeBackupFolder(uid,folder,name,blob){
   backupContext(uid);if(await folder.queryPermission({mode:'readwrite'})!=='granted')throw Error('Chưa cấp quyền ghi thư mục '+folder.name+'.');
   // Never overwrite an unrelated file; identical bytes mean a retry already succeeded.
   let existing;try{existing=await folder.getFileHandle(name)}catch(e){if(e.name!=='NotFoundError')throw e}
   if(existing){const old=await existing.getFile();if(old.size===blob.size&&await old.text()===await blob.text())return name;name=name.replace(/\.json$/,'_'+crypto.randomUUID().slice(0,12)+'.json')}
   backupContext(uid);const file=await folder.getFileHandle(name,{create:true}),writer=await file.createWritable();try{await writer.write(blob);await writer.close()}catch(e){try{await writer.abort()}catch{}throw e}return name;
 }
 let pendingFlushing=false;
 async function flushPending(uid,folder){
   if(!folder||pendingFlushing)return 0;
   const run=async()=>{if(pendingFlushing)return 0;pendingFlushing=true;let count=0;try{if(await folder.queryPermission({mode:'readwrite'})!=='granted')return 0;for(const key of await pendingKeys(uid)){backupContext(uid);const item=await localRecord(key);if(!item)continue;const name=await writeBackupFolder(uid,folder,item.name,item.blob);await removePending(key);count++;const message='Đã ghi file '+name+' vào '+folder.name+' (bù từ hàng đợi).';if(item.slot)await updateSchedule(uid,x=>x.lastSlot===item.slot?{...x,lastMessage:message,lastMethod:'folder'}:null);backupNotice(message)}return count}finally{pendingFlushing=false}};
   return navigator.locks?.request?navigator.locks.request('sags-backup-folder-'+pendingKind()+'-'+uid,{ifAvailable:true},lock=>lock?run():0):run();
 }
 async function grantBackupFolder(uid,folder){if(!folder)throw Error('Chưa chọn thư mục sao lưu.');const permission=await folder.requestPermission({mode:'readwrite'});backupContext(uid);if(permission!=='granted')throw Error('Chưa cấp quyền ghi. Chọn Cho phép; nếu trình duyệt có tùy chọn duy trì quyền, chọn Cho phép mỗi lần truy cập.');const count=await flushPending(uid,folder);backupNotice('Đã cấp quyền ghi thư mục '+folder.name+'.'+(count?' Đã lưu bù '+count+' file JSON.':''));return count}
 async function exportLocalBackup(uid,reason,slot='',forceDownload=false){
 const c=backupContext(uid);const started=new Date().toISOString();await draftWrites;const records=(await localHistory(uid)).filter(([,v])=>v!=null);backupContext(uid);const at=new Date().toISOString(),local={schema:BACKUP_SCHEMA,owner_uid:uid,exported_at:at,reason,scheduled_slot:slot,records};let payload=local;
 if(!standalone){if(!c.db)throw Error('Chưa kết nối Supabase. Chưa xuất bản FULL.');const {data,error}=await c.db.rpc('ops_manager_full_backup');if(error)throw Error('Chưa đọc được dữ liệu Manager: '+error.message);backupContext(uid);validateCloudBackup(data);payload={schema:FULL_BACKUP_SCHEMA,owner_uid:uid,exported_at:new Date().toISOString(),started_at:started,scheduled_slot:slot,reason,scope:'MANAGER_OPERATIONAL_ALL_HISTORY_AND_CURRENT_ACCOUNT_LOCAL',cloud:data,ereport_local:local,manifest:{cloud_counts:Object.fromEntries(FULL_TABLES.map(k=>[k,data.tables[k].length])),local_record_count:records.length,excluded:['AUTH_CREDENTIALS','RNS_DOCUMENT_BINARIES','OTHER_DEVICES_LOCAL','UNRECORDED_SENT_MEDIA'],notes:'Dữ liệu nguồn và lịch sử đang tồn tại; không tái tạo nội dung đã xóa trước khi ghi lịch sử. EREPORT local chỉ của tài khoản hiện tại trên thiết bị này.'}}}
 const name=(standalone?'EREPORT_':'BAO_CAO_MANAGER_FULL_')+payload.exported_at.replace(/\D/g,'')+'_'+reason+'_'+crypto.randomUUID().slice(0,12)+'.json';const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});if(blob.size>BACKUP_LIMIT)throw Error('File sao lưu vượt 100 MB. Không xuất file bị cắt; dữ liệu gốc giữ nguyên.');
 let fallback='',queued=false;
 if(!forceDownload){const folder=await backupFolder(uid);if(folder){try{const written=await writeBackupFolder(uid,folder,name,blob);return {method:'folder',message:'Đã ghi file '+written+' vào '+folder.name}}catch(e){backupContext(uid);fallback=e.message||String(e);try{await localRecord(pendingKey(uid,name),{name,blob,slot,at:new Date().toISOString()});queued=true}catch(err){fallback+='; không giữ được file chờ: '+err.message}}}}
 backupContext(uid);const u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);return {method:queued?'pending':'download',message:(fallback?'CHƯA GHI THƯ MỤC: '+fallback+'. ':'')+'Đã yêu cầu tải '+name+'; kiểm tra thư mục Tải xuống (trình duyệt có thể chặn).'+(queued?' Đã giữ bản JSON chờ lưu bù vào thư mục khi có quyền ghi.':'')}
 }
 // Atomic claim prevents duplicate daily exports across tabs.
 async function updateSchedule(uid,transform){const db=await localDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('records','readwrite'),store=tx.objectStore('records'),q=store.get(scheduleKey(uid));let result;q.onsuccess=()=>{try{const next=transform(q.result||{enabled:false,time:'08:00',lastSlot:'',lastMessage:''});if(next){store.put(next,scheduleKey(uid));result=next}}catch(e){tx.abort();reject(e)}};tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Không lưu được cấu hình sao lưu.'))})}finally{db.close()}}
 async function tickLocalBackup(){const c=ctx();if(!storageAllowed(c)||backupRunning||document.visibilityState==='hidden'||!standalone&&navigator.onLine===false)return;const uid=c.userId;backupRunning=true;let slot='',claim='';try{const folder=await backupFolder(uid);if(folder){try{await flushPending(uid,folder)}catch(e){backupNotice('Chưa lưu bù được vào thư mục: '+e.message)}}const cfg=await backupConfig(uid);if(!cfg.enabled||!validBackupTime(cfg.time)||cfg.retryAfter>Date.now())return;slot=dueSlot(cfg.time);if(cfg.lastSlot>=slot||cfg.enabledFrom&&slot<=cfg.enabledFrom)return;claim=crypto.randomUUID();const claimed=await updateSchedule(uid,x=>{if(!x.enabled||x.time!==cfg.time||x.lastSlot>=slot||x.enabledFrom&&slot<=x.enabledFrom||x.claimSlot===slot&&Date.now()-(x.claimAt||0)<300000)return null;return {...x,claimSlot:slot,claimAt:Date.now(),claim}});if(!claimed)return;const result=await exportLocalBackup(uid,'AUTO',slot);await updateSchedule(uid,x=>x.claim===claim?{...x,lastSlot:slot,lastMessage:result.message,lastMethod:result.method,claimSlot:'',claim:''}:null);if(ctx()?.userId===uid)backupNotice(result.message)}catch(e){if(claim)try{await updateSchedule(uid,x=>x.claim===claim?{...x,lastMessage:'Chưa sao lưu: '+e.message,claimSlot:'',claim:'',retryAfter:Date.now()+300000}:null)}catch{}if(ctx()?.userId===uid)backupNotice('Chưa sao lưu: '+e.message)}finally{backupRunning=false}}
 function startLocalBackup(){startLan();if(!backupTimer){backupTimer=setInterval(()=>{void tickLocalBackup()},60000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void tickLocalBackup()});window.addEventListener('focus',()=>void tickLocalBackup())}void tickLocalBackup()}
 async function renderBackupSettings(host){const c=guard(),uid=c.userId;host.append(el('h2',standalone?'SAO LƯU EREPORT LOCAL':'SAO LƯU TOÀN BỘ MANAGER'),el('p',standalone?'Chế độ offline chỉ xuất EREPORT của tài khoản này. Lịch FULL được đặt riêng ở Manager online.':'Xuất JSON toàn bộ các bảng nguồn và lịch sử nghiệp vụ Manager đang có trên Supabase, cùng EREPORT local của tài khoản hiện tại. Cần Internet và quyền ADMIN/DH. Không xuất mật khẩu, token, file văn bản RNS hoặc dữ liệu local của thiết bị khác.'),el('p','Tự sao lưu mỗi ngày (giờ VN), bù khi mở lại. Không xuất thêm khi lưu nháp/PDF.'));
 const cfg=await backupConfig(uid),folder=await backupFolder(uid),pending=(await pendingKeys(uid)).length;let permission='';if(folder)try{permission=await folder.queryPermission({mode:'readwrite'})}catch{permission='denied'}if(!host.isConnected||ctx()?.userId!==uid)return;
 const bar=row(host),enabled=input('checkbox','');enabled.checked=cfg.enabled;field(bar,'Bật sao lưu theo lịch',enabled);const time=field(bar,'Giờ sao lưu hằng ngày',input('time',cfg.time));const status=el('p',backupStatus||cfg.lastMessage||'Chưa có lần sao lưu theo lịch.','er395-backup-status');status.setAttribute('role','status');
 button('LƯU LỊCH',async()=>{backupContext(uid);if(!validBackupTime(time.value))throw Error('Giờ sao lưu không hợp lệ.');await updateSchedule(uid,x=>({...x,enabled:enabled.checked,time:time.value,enabledFrom:enabled.checked&&(!x.enabled||x.time!==time.value)?dueSlot(time.value):x.enabledFrom||'',lastMessage:x.lastMessage||''}));backupNotice(enabled.checked?'Đã đặt lịch hằng ngày lúc '+time.value+' (giờ Việt Nam).':'Đã tắt sao lưu theo lịch.');},bar);
 const controls=row(host);controls.classList.add('er409-backup-actions');button('CHỌN THƯ MỤC SAO LƯU',async()=>{if(!window.showDirectoryPicker)throw Error('Trình duyệt này không hỗ trợ chọn thư mục. Dùng thư mục Tải xuống.');const h=await window.showDirectoryPicker({id:'sags-backup',mode:'readwrite'});backupContext(uid);await localRecord(folderKey(uid),h);try{await grantBackupFolder(uid,h)}finally{render()}},controls);
 if(folder)button('CẤP LẠI QUYỀN GHI / LƯU BÙ',async()=>{try{await grantBackupFolder(uid,folder)}finally{render()}},controls);
 button('XUẤT JSON NGAY',async()=>{if(folder){try{await grantBackupFolder(uid,folder)}catch(e){backupNotice(e.message)}}const r=await exportLocalBackup(uid,'MANUAL');backupNotice(r.message)},controls).classList.add('er409-export-primary');
 button('DÙNG THƯ MỤC TẢI XUỐNG',async()=>{backupContext(uid);await localRecord(folderKey(uid),null);render()},controls);
 host.append(el('p','Đích lưu: '+(folder?folder.name+(permission==='granted'?' · ĐÃ CẤP QUYỀN GHI':' · CHƯA CẤP QUYỀN GHI'):'Tải xuống · tùy quyền trình duyệt')),el('p','File JSON chờ lưu bù: '+pending+'. Khi có quyền ghi, hệ thống sẽ lưu bù; không tải xuống lặp lại.','er404-pending'),status);const openTrace=renderFullTrace(host,uid);await renderLan(host,uid);
 const file=input('file','');file.accept='.json,application/json';host.append(el('p','File FULL: mở báo cáo để xem; chỉ khôi phục EREPORT local khi đồng ý.'));field(host,'KHÔI PHỤC JSON CÙNG TÀI KHOẢN',file);file.onchange=async()=>{try{const selected=file.files[0];if(!selected)return;if(selected.size>BACKUP_LIMIT)throw Error('File vượt 100 MB.');const data=JSON.parse(await selected.text());if(data.schema===FULL_BACKUP_SCHEMA){if(data.owner_uid!==uid)throw Error('File FULL không thuộc tài khoản này.');await openTrace(data)}const records=validateLocalBackup(data.schema===FULL_BACKUP_SCHEMA?data.ereport_local:data,uid);if(!confirm('Khôi phục '+records.length+' bản ghi? Dữ liệu đang có được giữ nguyên; chỉ bổ sung bản ghi chưa tồn tại, không ghi đè.'))return;const result=await restoreLocalBackup(uid,records);backupNotice('Đã bổ sung '+result.added+' bản ghi; bỏ qua '+result.skipped+' bản ghi đã có hoặc trùng.');}catch(e){backupNotice('Chưa khôi phục: '+e.message)}finally{file.value=''}};
 }
 function validateCloudBackup(data){if(!data||data.schema!=='sags-manager-cloud-full-v1'||!Number.isFinite(Date.parse(data.captured_at))||!data.tables||Object.keys(data.tables).length!==FULL_TABLES.length||FULL_TABLES.some(k=>!Array.isArray(data.tables[k])||data.tables[k].some(r=>!r||typeof r!=='object'||Array.isArray(r))))throw Error('Thiếu hoặc sai dữ liệu nguồn Manager. Không xác nhận bản FULL.');return data}

 // V4.2: no live database access in the archive viewer. Only read queries are exposed.
 function archiveReadDb(source){
   return {from(name){if(!Object.hasOwn(source,name)||!Array.isArray(source[name]))throw Error('Thiếu nguồn '+name+' trong file.');let data=source[name].slice();const query={select(){return query},eq(k,v){data=data.filter(x=>x[k]===v);return query},in(k,v){data=data.filter(x=>v.includes(x[k]));return query},gte(k,v){data=data.filter(x=>x[k]>=v);return query},lt(k,v){data=data.filter(x=>x[k]<v);return query},maybeSingle(){return Promise.resolve(data.length>1?{data:null,error:{message:'Trùng bản ghi '+name}}:{data:data[0]||null,error:null})},then(ok,fail){return Promise.resolve({data,error:null}).then(ok,fail)}};return query}};
 }
 const archiveDayOf=r=>r.service_date||r.flight_date||r.report_data?.date||r.report_data?.c?.date||'';
 function archiveDates(source,local=[]){return [...new Set([...Object.values(source).flatMap(rows=>rows.map(archiveDayOf)),...local.map(([k])=>k[2])].filter(validDay))].sort().reverse()}
 function archiveTable(host,heads,rows){if(!rows.length){host.append(el('p','Không có dữ liệu trong file cho mục này.'));return}const wrap=el('div');wrap.style.cssText='overflow-x:auto;max-width:100%';const t=el('table');t.style.cssText='width:100%;border-collapse:collapse;font-size:13px;white-space:pre-wrap';const h=el('thead'),tr=el('tr');for(const x of heads){const n=el('th',x);n.style.cssText='background:#e7f2f7;border:1px solid #b9cddc;padding:8px;text-align:left';tr.append(n)}h.append(tr);t.append(h);const body=el('tbody');for(const r of rows){const row=el('tr');for(const x of r){const td=el('td',x==null||x===''?'—':String(x));td.style.cssText='border:1px solid #b9cddc;padding:8px;vertical-align:top';row.append(td)}body.append(row)}t.append(body);wrap.append(t);host.append(wrap)}
 function archiveHTML(host,html){const doc=new DOMParser().parseFromString(html,'text/html');for(const n of doc.querySelectorAll('script,iframe,object,embed,link,meta,base,form,style,foreignObject,animate,set,animateMotion,animateTransform'))n.remove();for(const n of doc.querySelectorAll('*'))for(const a of [...n.attributes])if(/^on/i.test(a.name)||/^(src|srcset|href|xlink:href|action|formaction|style)$/i.test(a.name)&&!(n.tagName==='IMG'&&a.name==='src'&&a.value==='./assets/logo-sags.png'))n.removeAttribute(a.name);host.append(...doc.body.childNodes)}
 function archiveCanvas(host,canvas,name){canvas.style.cssText='display:block;width:100%;max-width:100%;height:auto;background:white';host.append(canvas);button('TẢI PNG',()=>{canvas.toBlob(blob=>{if(!blob)return;const u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download=name+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)})},host)}
 function archiveTime(v){return Number.isInteger(v)?String(Math.floor(v/60)%24).padStart(2,'0')+':'+String(v%60).padStart(2,'0')+(v>=1440?' (+1)':''):'—'}
 function archivePanel(host,title,job){const section=el('details');section.style.cssText='border:1px solid #b9cddc;border-radius:10px;padding:12px;margin:8px 0;background:white;min-width:0;overflow:hidden';section.append(el('summary',title));section.firstChild.style.cssText='font-weight:750;cursor:pointer;color:#173d5f';const body=el('div');section.append(body);let loaded=false;section.ontoggle=async()=>{if(!section.open||loaded)return;loaded=true;body.append(el('p','Đang dựng báo cáo từ file…'));try{const dest=el('div');dest.style.cssText='max-width:100%;overflow-x:auto';await job(dest);body.replaceChildren(dest)}catch(e){body.textContent='Không thể dựng báo cáo này: '+e.message;loaded=false}};host.append(section);return section}
 const archiveShift=(()=>{
const ITEMS=[[1,'Công tác phục vụ bay',['Đảm bảo phục vụ bay','Ảnh hưởng phục vụ'],'Công tác phục vụ bay đảm bảo.'],[2,'Chuyến bay delayed > 15 phút',['Không delayed','Có chuyến delayed'],'Không có chuyến bay delayed trên 15 phút.'],[3,'Nhân lực / trang thiết bị (GSE)',['Đáp ứng yêu cầu','Thiếu / hạn chế'],'Nhân lực và trang thiết bị đáp ứng yêu cầu phục vụ.'],[4,'Khách khai báo mất đồ HLKG',['NIL','Có phát sinh'],'Không ghi nhận khách khai báo mất đồ HLKG.'],[5,'Bất thường phục vụ / AN-AT',['NIL','Có phát sinh'],'Không ghi nhận bất thường phục vụ / AN-AT.'],[6,'Sai lỗi / KPH',['NIL','Có phát sinh'],'Không ghi nhận sai lỗi / KPH.'],[7,'Phản ánh / Khen ngợi HHK',['NIL','Phản ánh','Khen ngợi','Phản ánh và khen ngợi'],'Không ghi nhận phản ánh hoặc khen ngợi từ HHK.'],[9,'Chỉ đạo của Ban TGĐ',['NIL','Có chỉ đạo'],'Không có chỉ đạo của Ban TGĐ trong ca.']];
const C=[['Lịch bay và sản lượng','Lịch bay, sản lượng, biến động STA/STD.'],['Khung giờ cao điểm','Cụm chuyến, thời điểm cao điểm, mức độ chồng lấn.'],['Tàu thân rộng / chuyến đặc biệt','Loại tàu, yêu cầu riêng, phương án phục vụ.'],['Vị trí đỗ và hạ tầng','Phân bãi, luồng di chuyển, đường công vụ.'],['Nhân lực khai thác','Quân số, bố trí và tăng cường nhân lực.'],['GSE trọng yếu','Khả dụng, hạn chế, phương án thay thế.'],['Hành lý – hàng hóa','Booking, bàn giao, phương án phục vụ.'],['OTP và chất lượng','Tiến độ, nguy cơ chậm STD, quay đầu sát.'],['An toàn – an ninh','FOD, luồng tuyến, kiểm soát khu vực phục vụ.'],['Kết quả xử lý tồn tại','Tình trạng khắc phục, phương án dự phòng, theo dõi.']];
function validDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>='2026-12-01'&&s<='9999-12-31'&&!isNaN(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s}
function conclusion(r){let good=r.criteria.filter(x=>x.result==='Phù hợp').length,bad=r.criteria.filter(x=>x.result==='Không phù hợp').length,missing=r.criteria.filter(x=>x.result==='Không phù hợp'&&!x.remark.trim()).length;let result=good+bad===10&&!missing?(bad?'Không phù hợp':'Phù hợp'):'';let notes=r.criteria.filter(x=>x.remark.trim()).map(x=>'• '+C[x.id-1][0]+': '+x.remark);return {status:result,detail:result?notes.join('\n'):'',good,bad,missing}}
function validate(r){let e=[];if(!validDate(r.date))e.push('Ngày khai thác chưa hợp lệ (từ 01/12/2026)');if(!['Sáng','Tối'].includes(r.shift))e.push('Ca trực chưa hợp lệ');if(!r.reporter.trim())e.push('Thiếu người báo cáo');ITEMS.forEach((x,i)=>{let y=r.items[i];if(!x[2].includes(y.status))e.push('Mục '+x[0]+': chưa xác nhận');else if(y.status!==x[2][0]&&!y.detail.trim())e.push('Mục '+x[0]+': thiếu nội dung xử lý')});let c=conclusion(r);if(c.good+c.bad<10)e.push('Còn '+(10-c.good-c.bad)+' tiêu chí chưa kết luận');if(c.missing)e.push('Thiếu '+c.missing+' nhận xét Không phù hợp');return e}
function rows(r){let a=r.items.map((y,i)=>({id:y.id,title:ITEMS[i][1],status:y.status,detail:y.detail.trim()?y.detail:y.status===ITEMS[i][2][0]?ITEMS[i][3]:''}));let c=conclusion(r);a.push({id:8,title:'Đánh giá / Dự báo khai thác',status:c.status,detail:c.detail});return a.sort((a,b)=>a.id-b.id)}
function strict(r){if(!r||!validDate(r.date)||!['Sáng','Tối'].includes(r.shift)||typeof r.reporter!=='string'||!Array.isArray(r.items)||!Array.isArray(r.criteria))throw Error('Cấu trúc ngày/ca hoặc dữ liệu không hợp lệ');let check=(arr,ids,field,note,opts)=>{if(arr.length!==ids.length)throw Error('Sai số lượng mục hoặc tiêu chí');return ids.map((id,i)=>{let matches=arr.filter(x=>x&&x.id===id);if(matches.length!==1)throw Error('Thiếu/trùng mã '+id);let x=matches[0];if(typeof x[field]!=='string'||typeof x[note]!=='string'||!(x[field]===''||opts(i).includes(x[field])))throw Error('Sai giá trị tại mã '+id);return {id,[field]:x[field],[note]:x[note]}})};if(r.items.length!==9||r.items.filter(x=>x?.id===8).length!==1)throw Error('Yêu cầu đủ 9 mục, kể cả mục 8');let result={date:r.date,shift:r.shift,reporter:r.reporter,items:check(r.items.filter(x=>x?.id!==8),ITEMS.map(x=>x[0]),'status','detail',i=>ITEMS[i][2]),criteria:check(r.criteria,C.map((x,i)=>i+1),'result','remark',()=>['Phù hợp','Không phù hợp']),...(typeof r.savedAt==='string'?{savedAt:r.savedAt}:{}),...(typeof r.updatedAt==='string'?{updatedAt:r.updatedAt}:{}),...(Number.isInteger(r.revision)&&r.revision>=1?{revision:r.revision}:{})};let derived=conclusion(result),item8=r.items.find(x=>x.id===8);const legacyDetail=derived.status?(derived.detail?'RÚT KINH NGHIỆM:\n'+derived.detail:'Không có nội dung rút kinh nghiệm.'):'';const detailMatches=d=>d===derived.detail||d===legacyDetail;if(item8.status!==derived.status||r.conclusion?.status!==derived.status||item8.detail!==r.conclusion?.detail||!detailMatches(item8.detail))throw Error('Mục 8 không khớp 10 tiêu chí');return result}
 return {strict,rows,criteria:C,validate};
 })();
 function archiveDayView(host,source,local=[],fixedDay='',uid=owner){
   const dates=archiveDates(source,local);if(fixedDay&&!dates.includes(fixedDay))dates.unshift(fixedDay);
   if(!dates.length){host.append(el('p','File không có ngày khai thác.'));return}
   const quickDates=new Set((source.ops_shift_report_history||[]).map(archiveDayOf));const tools=row(host),daySelect=field(tools,'Ngày khai thác',select(dates.map(x=>[x,x.split('-').reverse().join('/')+(quickDates.has(x)?' · Có báo cáo nhanh':'')]),fixedDay||dates.find(x=>quickDates.has(x))||dates[0]));if(quickDates.size)button('NGÀY CÓ BÁO CÁO NHANH MỚI NHẤT',()=>{daySelect.value=dates.find(x=>quickDates.has(x));draw()},tools);const result=el('div');host.append(result);
   function draw(){backupContext(uid);const d=daySelect.value;result.replaceChildren();const dayRows=k=>(source[k]||[]).filter(r=>archiveDayOf(r)===d);
     const revisions=dayRows('ops_forecast_snapshots'),saved=dayRows('ops_report_history'),flights=dayRows('ops_flights'),shift=dayRows('ops_shift_report_history');
     const best=revisions.slice().sort((a,b)=>b.revision-a.revision)[0],schedule=best?.payload?.flights||flights;
     const readDb=archiveReadDb(source);const rebuild=async revision=>{backupContext(uid);const api=root.SagsReportV19;if(!api)throw Error('Chưa nạp bộ dựng báo cáo.');const c=await api.source(readDb,d,revision,'Không lưu tên người lập trong nguồn tái dựng');return api.build(c)};
     result.append(el('h3','HỒ SƠ NGÀY '+d.split('-').reverse().join('/')),el('p','Chỉ đọc file. Bản tái dựng có thể khác bản phát hành; không bổ sung dữ liệu thiếu.'));
     archivePanel(result,'LỊCH BAY VÀ SẢN LƯỢNG · '+schedule.length+' hồ sơ',dest=>{if(!schedule.length){dest.append(el('p','Không có lịch bay.'));return}dest.append(el('h3','Lịch bay '+d),el('p','Đến: '+schedule.filter(x=>x.arrival).length+' · Đi: '+schedule.filter(x=>x.departure).length+(best?' · Dự báo lần '+best.revision:'')));archiveTable(dest,['Đến','Chặng đến','STA','Đi','Chặng đi','STD','Đăng bạ','Loại tàu','Bãi','PAX đến','PAX đi'],schedule.map(x=>[x.arrival,x.arrival_route,archiveTime(x.sta_min),x.departure,x.departure_route,archiveTime(x.std_min),x.aircraft_reg,x.aircraft_type,x.bay,x.arrival_pax,x.departure_pax]))});
     archivePanel(result,'BÁO CÁO BAN TGĐ / DỰ BÁO ĐÃ LƯU · '+saved.length+' phiên bản',dest=>{if(!saved.length){dest.append(el('p','Không có bản phát hành được lưu. Xem mục dự báo tái dựng nếu có nguồn.'));return}for(const x of saved.slice().sort((a,b)=>String(b.saved_at).localeCompare(String(a.saved_at))))archivePanel(dest,'Lần '+x.revision+' · '+(x.saved_at||'Không có giờ lưu'),body=>{const p=x.report_data;if(!p||p.c?.date!==d||p.c?.revision!==x.revision)throw Error('Bản lưu không khớp ngày/phiên bản.');archiveHTML(body,root.SagsReportV19.renderHtml(p))})});
     for(const rev of [1,2])archivePanel(result,'DỰ BÁO KHAI THÁC LẦN '+rev+(revisions.some(x=>x.revision===rev)?' · Có nguồn':' · Không có nguồn'),async dest=>{if(!revisions.some(x=>x.revision===rev)){dest.append(el('p','Không có lịch dự báo lần này.'));return}dest.append(el('p','Tái dựng từ nguồn sao lưu; không phải bản phát hành lịch sử.'));archiveHTML(dest,root.SagsReportV19.renderHtml(await rebuild(rev)))});
     archivePanel(result,'RADAR CAO ĐIỂM',async dest=>{if(!schedule.length){dest.append(el('p','Không có lịch bay để dựng Radar.'));return}const data=await rebuild(best?.revision||null);data.radar=root.SagsRadarReportV28.analyze(data.c.rows,data.c.revision);archiveHTML(dest,root.SagsRadarReportV28._test.reportHtml(data))});
     archivePanel(result,'BÁO CÁO VIBER / KẾ HOẠCH SẢN LƯỢNG',async dest=>{if(!best){dest.append(el('p','Không có lịch dự báo đã lưu để dựng ảnh.'));return}const api=root.SagsProductionV362,report=await api.load(readDb,d);dest.append(el('p',api.message(d)));archiveCanvas(dest,api.draw(report),'VIBER_'+d)});
     const quickPanel=archivePanel(result,'BÁO CÁO NHANH CA TRỰC · '+shift.length+' phiên bản',dest=>{if(!shift.length){dest.append(el('p','Không có báo cáo ca trực đã lưu.'));return}for(const x of shift.slice().sort((a,b)=>String(a.shift).localeCompare(String(b.shift))||b.revision-a.revision))archivePanel(dest,x.shift+' · '+(x.revision==null?'Không ghi phiên bản':'Lần '+x.revision)+' · '+(x.saved_at||''),body=>{const r=archiveShift.strict(x.report_data);if(r.date!==d||r.shift!==x.shift||(r.revision!=null&&r.revision!==x.revision))throw Error('Ngày/ca/phiên bản không khớp.');body.append(el('h2','BÁO CÁO NHANH CA TRỰC'),el('p','Ngày: '+r.date+' · Ca: '+r.shift+' · Người báo cáo: '+r.reporter));archiveTable(body,['STT','NỘI DUNG','TÌNH TRẠNG','NỘI DUNG PHÁT SINH / XỬ LÝ'],archiveShift.rows(r).map(y=>[y.id,y.title,y.status,y.detail]));body.append(el('h3','ĐÁNH GIÁ CÔNG TÁC DỰ BÁO KHAI THÁC'));archiveTable(body,['STT','TIÊU CHÍ','ĐÁNH GIÁ','NHẬN XÉT'],r.criteria.map((y,i)=>[y.id,archiveShift.criteria[i][0],y.result,y.remark]))})});
     if(shift.length)quickPanel.open=true;
     archivePanel(result,'XE GIAO CA',async dest=>{const records=dayRows('ops_shift_transport_v2'),extra=dayRows('ops_shift_transport_rows');if(!records.length&&!extra.length){dest.append(el('p','Không có bảng xe giao ca V2 trong file.'));return}const api=root.SagsShuttleExport._test;const logo=new Image();await new Promise((ok,no)=>{logo.onload=ok;logo.onerror=()=>no(Error('Không đọc được logo'));logo.src='./assets/logo-sags.png'});archiveCanvas(dest,api.draw({date:d,rows:api.normalize(records,extra,d)},logo),'XE_GIAO_CA_'+d)});
     archivePanel(result,'BÁO CÁO CÁC PHÒNG / NGUỒN LỰC',dest=>{const units={'DH':'Điều hành','PVHK':'Phục vụ hành khách','KTS':'Phục vụ sân đỗ','KHO':'Kho hàng','QA_IT':'QA & IT'};for(const [u,label] of Object.entries(units)){const plans=dayRows('ops_unit_forecasts').filter(x=>x.unit===u),notes=dayRows('ops_unit_quick_reports').filter(x=>x.unit===u),staff=dayRows('ops_staff_capacity').filter(x=>x.unit===u);dest.append(el('h3',label));for(const p of plans){dest.append(el('p','Trạng thái: '+(p.status||'Chưa xác nhận')+' · '+(p.confirmed_at||'')));archiveTable(dest,['Nội dung','Kết quả'],(root.SagsUnitReportV329?.sourceItems(u,p.details)||[]).map(x=>[x.label,x.value]))}archiveTable(dest,['Nội dung gửi ĐH','Cập nhật'],notes.map(x=>[x.report_text,x.updated_at]));archiveTable(dest,['Ca','Vị trí','Số lượng','Xác nhận'],staff.map(x=>[x.shift,x.role_code,x.quantity,x.confirmed_at]))}dest.append(el('h3','Thiết bị / hạn chế GSE'));archiveTable(dest,['Thiết bị','Tình trạng','Ảnh hưởng','Phương án'],dayRows('ops_gse_issues').map(x=>[x.equipment_id,x.issue_status,x.impact,x.workaround]));dest.append(el('h3','Kế hoạch kho hàng'));archiveTable(dest,['Chuyến','Chiều','Khối lượng KG','Ghi chú'],dayRows('ops_warehouse_cargo_plan').map(x=>[x.flight_no||x.flight,x.side,x.cargo_kg,x.note]))});
     archivePanel(result,'EREPORT / BBBT · Hồ sơ có trong file',dest=>{let n=0;const add=(code,title,values)=>{const f=HISTORICAL_FORMS.find(f=>f.id===code);if(!f)return;n++;archivePanel(dest,title+' · '+f.code,body=>body.append(paper(f,values||{},false)))};for(const [k,v] of local.filter(([k])=>k[2]===d)){if(k[0]==='working')add(k[4],[v.flight?.arrival,v.flight?.departure].filter(Boolean).join(' / ')||k[3]+' · Bản đang làm',v.fields);if(k[0]==='docs')for(const x of v)add(k[4],([x.payload?.flight?.arrival,x.payload?.flight?.departure].filter(Boolean).join(' / ')||k[3])+' · Lần '+x.revision,x.payload?.fields)}for(const x of dayRows('ops_ereport_revisions'))add(x.form_code,'Lịch sử máy chủ · '+x.flight_id+' · Lần '+x.revision,x.payload?.fields);if(!n)dest.append(el('p','Không có biểu mẫu EREPORT trong file này. Dữ liệu local máy khác không thuộc phạm vi sao lưu.'))});
     const archived=dayRows('ops_daily_archive');if(archived.length)archivePanel(result,'CÁC BẢN CHỤP HỒ SƠ NGÀY · '+archived.length,dest=>{for(const x of archived)archivePanel(dest,(x.captured_at||'Không có giờ lưu')+' · '+(x.source||''),body=>{const p=validArchive(x.payload);archiveDayView(body,p.tables,[],d,uid)})});
   }daySelect.onchange=draw;draw();
 }

 function readCloudBackup(data){
   if(!data||data.schema!=='sags-manager-cloud-full-v1'||!Number.isFinite(Date.parse(data.captured_at))||!data.tables||typeof data.tables!=='object'||Array.isArray(data.tables))throw Error('File FULL không đúng cấu trúc.');
   const keys=Object.keys(data.tables);if(!keys.length||keys.some(k=>!FULL_TABLES.includes(k)||!Array.isArray(data.tables[k])||data.tables[k].some(r=>!r||typeof r!=='object'||Array.isArray(r))))throw Error('Nguồn dữ liệu không hợp lệ.');
   return {tables:data.tables,missing:FULL_TABLES.filter(k=>!keys.includes(k))};
 }
 function archiveQuickSource(p){
   if(p.schemaVersion!==1||p.templateVersion!=='V32'||!Array.isArray(p.reports)||p.reports.length>20000)throw Error('File báo cáo nhanh không hợp lệ.');
   return {ops_shift_report_history:p.reports.map(r=>{const v=archiveShift.strict(r);return {service_date:v.date,shift:v.shift,revision:v.revision??null,saved_at:v.savedAt||v.updatedAt||'',report_data:r}})};
 }
 function renderFullTrace(host,uid){
 const area=el('section',null,'er395-trace');host.append(area);area.append(el('h3','KHO BÁO CÁO ĐÃ SAO LƯU'),el('p','Nhập JSON, chọn ngày và mở từng báo cáo. Chỉ đọc, không ghi lại Supabase hay dữ liệu local.'));
 const file=input('file','');file.accept='.json,application/json';field(area,'Mở file JSON để truy soát',file);const result=el('div');area.append(result);
 let ticket=0;async function show(p,t=++ticket){result.replaceChildren();try{if(t!==ticket)return;backupContext(uid);let source,local=[],fixed='';
 if(p.schema===FULL_BACKUP_SCHEMA){if(p.owner_uid!==uid)throw Error('File FULL không thuộc tài khoản này.');const read=readCloudBackup(p.cloud);source=read.tables;if(read.missing.length)result.append(el('p','File phiên bản cũ hoặc chưa đủ nguồn: '+read.missing.join(', ')+'. Chỉ xem dữ liệu hiện có.'));if(p.ereport_local){try{local=validateLocalBackup(p.ereport_local,uid).map(([k,v])=>[JSON.parse(k),v])}catch(e){result.append(el('p','Không đọc được EREPORT local: '+e.message))}}}
 else if(p.schema==='sags-cxr.shift-report'){source=archiveQuickSource(p);}
 else if(p.schema===BACKUP_SCHEMA){source={};local=validateLocalBackup(p,uid).map(([k,v])=>[JSON.parse(k),v])}
 else{const daily=validArchive(p);source=daily.tables;fixed=daily.service_date}
 result.append(el('p','Bản sao lưu: '+(p.exported_at||p.captured_at||'Không có giờ lưu')));archiveDayView(result,source,local,fixed,uid)
 }catch(e){if(t===ticket)result.textContent='Không mở được file: '+e.message}}
 file.onchange=async()=>{const t=++ticket;try{const x=file.files[0];if(!x)return;if(x.size>BACKUP_LIMIT)throw Error('File vượt 100 MB.');const p=JSON.parse(await x.text());if(t===ticket)await show(p,t)}catch(e){if(t===ticket)result.textContent='Không mở được file: '+e.message}finally{if(t===ticket)file.value=''}};return show;
 }
 const backupObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x),backupStamp=x=>typeof x==='string'&&Number.isFinite(Date.parse(x)),backupText=x=>typeof x==='string'&&x.length>0&&x.length<=200;
 function validateLocalBackup(data,uid){
 if(!backupObject(data)||data.schema!==BACKUP_SCHEMA||data.owner_uid!==uid||!backupStamp(data.exported_at)||!Array.isArray(data.records)||data.records.length>20000)throw Error('File sai cấu trúc hoặc không thuộc tài khoản đang mở.');
 const seen=new Set(),out=[];
 const stampOrEmpty=x=>x==null||backupStamp(x);
 function fieldValues(v,formCode){const f=FORMS.find(x=>x.id===formCode);if(!f||!backupObject(v))return false;const defs=new Map(f.fields.map(d=>[d.key,d]));return Object.entries(v).every(([k,x])=>defs.has(k)&&(x==null||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)||typeof x==='string'&&x.length<=5000000&&(!x.startsWith('data:')||(defs.get(k).type==='signature'&&signatureValue(x)||defs.get(k).type==='photo'&&photoValue(x)))))}
 function flightValid(v,d,id){return backupObject(v)&&String(v.id)===String(id)&&v.service_date===d}
 for(const entry of data.records){if(!Array.isArray(entry)||entry.length!==2)throw Error('Bản ghi không hợp lệ.');const [k,v]=entry;if(!Array.isArray(k)||k[1]!==uid||!validDay(k[2])||!['flights','docs','working'].includes(k[0]))throw Error('Khóa bản ghi không hợp lệ.');const [kind,,d,id,formCode]=k,key=JSON.stringify(k);if(seen.has(key))throw Error('File có khóa trùng.');seen.add(key);
 if(kind==='flights'){if(k.length!==3||!backupObject(v)||!backupStamp(v.at)||!Array.isArray(v.flights)||!v.flights.every(x=>flightValid(x,d,x?.id)&&backupText(String(x.id??''))))throw Error('Lịch bay không hợp lệ.')}
 else{requireForm(formCode);if(k.length!==5||!backupText(id)||!FORMS.some(x=>x.id===formCode))throw Error('Mã chuyến hoặc biểu mẫu không hợp lệ.');
 if(kind==='working'){if(!backupObject(v)||!backupText(v.document_id)||!Number.isInteger(v.revision)||v.revision<0||!backupStamp(v.at)||!fieldValues(v.fields,formCode)||!stampOrEmpty(v.completed_at)||!stampOrEmpty(v.exported_at)||v.flight&&!flightValid(v.flight,d,id))throw Error('Bản nháp không hợp lệ.')}
 else{const revisions=new Set();if(!Array.isArray(v)||!v.every(r=>{const key=r?.document_id+'|'+r?.revision;if(revisions.has(key))return false;revisions.add(key);return backupObject(r)&&backupText(r.document_id)&&Number.isInteger(r.revision)&&r.revision>0&&r.created_by===uid&&String(r.flight_id)===id&&r.service_date===d&&r.form_code===formCode&&backupStamp(r.created_at)&&r.payload?.schema==='sags-ereport-draft-v1'&&['DRAFT','COMPLETED'].includes(r.payload.status)&&fieldValues(r.payload.fields,formCode)&&stampOrEmpty(r.payload.completed_at)&&stampOrEmpty(r.payload.exported_at)&&(!r.payload.flight||flightValid(r.payload.flight,d,id))}))throw Error('Lịch sử phiên bản không hợp lệ.')}
 }out.push([key,v])}return out
 }
 async function restoreLocalBackup(uid,records){backupContext(uid);await draftWrites;backupContext(uid);const db=await localDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('records','readwrite'),store=tx.objectStore('records');let added=0,skipped=0;for(const [key,v] of records){const q=store.get(key);q.onsuccess=()=>{if(q.result!==undefined&&q.result!==null){skipped++;return}store.put(v,key);for(const id of purgeDocIds(JSON.parse(key)[0],v))store.delete(purgeDocKey(uid,id));lanMark(store,key);added++}}tx.oncomplete=()=>resolve({added,skipped});tx.onerror=tx.onabort=()=>reject(tx.error||Error('Không khôi phục được dữ liệu.'))})}finally{db.close()}}
 const flightSnapshot=()=>{const f=flights.find(x=>x.id===flightId);return f?{...f,id:String(f.id),service_date:day}:null};
 // Device-wide, non-exportable serial range state. IDB read/write transactions serialize all tabs.
 const bbbtRangeKey=localKey('bbbt-device-range-v550');
 const bbbtRangeValid=p=>!!p&&Number.isInteger(p.block_no)&&p.block_no>=1&&p.block_no<=99&&Number.isInteger(p.next)&&p.next>=1&&p.next<=10000;
 function bbbtSerialText(block,n){if(!Number.isInteger(block)||block<1||block>99||!Number.isInteger(n)||n<1||n>9999)throw Error('Dải SERI không hợp lệ.');return 'SAGS CXR '+String(block).padStart(2,'0')+String(n).padStart(4,'0')}
 async function bbbtRangeTransaction(change){const db=await localDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('records','readwrite',{durability:'strict'}),st=tx.objectStore('records'),q=st.get(bbbtRangeKey);let result,reason;q.onsuccess=()=>{try{const out=change(q.result);result=out.result;if(out.state)st.put(out.state,bbbtRangeKey)}catch(e){reason=e;tx.abort()}};tx.oncomplete=()=>resolve(result);tx.onerror=tx.onabort=()=>reject(reason||tx.error||Error('Không lưu được dải SERI.'))})}finally{db.close()}}
 let bbbtProvisioning=null;
 async function provisionBbbtRange(c){
  const local=await localRecord(bbbtRangeKey);if(bbbtRangeValid(local)&&local.next<=9999)return local;
  if(standalone||!c?.db||!formAllowed(c)||ctx()?.userId!==c.userId)throw Error('Máy chưa có dải SERI hoặc đã hết số. Mở Manager online để cấp dải.');
  if(bbbtProvisioning)return bbbtProvisioning;
  bbbtProvisioning=(async()=>{const pending=await bbbtRangeTransaction(p=>{if(bbbtRangeValid(p)&&p.next<=9999)return {result:p};if(p?.device_id&&p?.allocated_by===c.userId&&!p.block_no)return {result:p};const state={device_id:crypto.randomUUID(),allocated_by:c.userId};return {state,result:state}});if(bbbtRangeValid(pending)&&pending.next<=9999)return pending;
   const {data,error}=await c.db.rpc('manager_ereport_allocate_bbbt_range',{p_device:pending.device_id});if(error)throw Error(error.message||'Không cấp được dải SERI.');if(ctx()?.userId!==c.userId||data?.device_id!==pending.device_id||!Number.isInteger(data.block_no)||data.block_no<1||data.block_no>99)throw Error('Dải SERI không hợp lệ hoặc phiên đã thay đổi.');
   return bbbtRangeTransaction(p=>{if(p?.device_id!==pending.device_id)throw Error('Yêu cầu cấp dải đã thay đổi.');if(bbbtRangeValid(p))return {result:p};const state={...pending,block_no:data.block_no,next:1};return {state,result:state}})
  })();try{return await bbbtProvisioning}finally{bbbtProvisioning=null}
 }
 // One guided prompt per missing/exhausted range in the current login session.
 // A valid device range is shared by accounts and never needs another allocation.
 let bbbtPromptTask=null;
 const bbbtAsked=new Set();
 async function requestBbbtRange(c,manual=false){
  const usable=p=>bbbtRangeValid(p)&&p.next<=9999;
  const first=await localRecord(bbbtRangeKey);if(usable(first))return first;
  if(standalone||navigator.onLine===false||!c?.db||!formAllowed(c)||ctx()?.userId!==c.userId)return null;
  if(bbbtPromptTask)return bbbtPromptTask;
  const run=async()=>{const p=await localRecord(bbbtRangeKey);if(usable(p))return p;
   if(!formAllowed(ctx())||ctx()?.userId!==c.userId||navigator.onLine===false)return null;
   const key=c.userId+'|'+(bbbtRangeValid(p)?'exhausted:'+p.block_no:'missing');
   if(!manual&&bbbtAsked.has(key))return null;
   bbbtAsked.add(key);
   const reason=bbbtRangeValid(p)?'Dải SERI BBBT trên máy này đã hết số.':'Máy này chưa có dải SERI BBBT.';
   if(!confirm(reason+'\\n\\nBấm OK để hệ thống tự cấp dải SERI mới cho máy. Chỉ cần cấp một lần, sau đó tự dùng cho đến khi hết. Bấm Hủy để cấp sau.'))return null;
   return provisionBbbtRange(c);
  };
  const task=navigator.locks?.request?navigator.locks.request('sags-bbbt-range-prompt-v566',run):run();
  bbbtPromptTask=task;
  try{return await task}finally{if(bbbtPromptTask===task)bbbtPromptTask=null}
 }
 async function checkBbbtAtLogin(){const c=ctx();if(!standalone&&formAllowed(c))try{const p=await requestBbbtRange(c);if(p&&ctx()?.userId===c.userId){const n=document.getElementById('er566RangeInfo');if(n)n.textContent=bbbtRangeLabel(p)}}catch(e){msg('SERI BBBT: '+e.message,true)}}
 async function allocateBbbtSerial(c,d,manual=false){
  if(!await requestBbbtRange(c,manual))throw Error('Chưa có dải SERI hoặc đã hết số. Kết nối Manager online và bấm CẤP SERI BBBT để cấp.');
  return bbbtRangeTransaction(p=>{if(!bbbtRangeValid(p)||p.next>9999)throw Error('Đã hết dải SERI. Kết nối Manager online để cấp thêm.');const result=bbbtSerialText(p.block_no,p.next);return {state:{...p,next:p.next+1},result}})
 }
 function bbbtRangeLabel(p){return bbbtRangeValid(p)?'Dải '+String(p.block_no).padStart(2,'0')+' · còn '+(10000-p.next)+' SERI':'Chưa có dải SERI BBBT trên máy'}
 async function ensureBbbtSerial(legacy=false){if(formId!=='bbbt'||!docId||fields.bbbtSerial||rev>0&&!legacy)return;const c=guard(),d=day,id=docId;let number;try{number=await allocateBbbtSerial(c,d,legacy)}catch(e){if(legacy)throw e;msg(e.message,true);return false}guard();if(day!==d||docId!==id||formId!=='bbbt')throw Error('Hồ sơ đã thay đổi.');fields.bbbtSerial=number;markEdited();queueLocalDraft();await draftWrites;const stored=await localRecord(localKey('working',c.userId,d,flightId,formId));if(stored?.fields?.bbbtSerial!==number)throw Error('Chưa lưu được số seri BBBT.')}
 function formDateField(def){return def?.type==='date'||['bbbtDateText','FSAGS54_flightDate','clc94_flightDate'].includes(def?.key)}
 function formDateDisplay(def,value){if(!formDateField(def)||typeof value!=='string')return value;return value.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g,(m,y,mo,d)=>validDay(m)?d+'/'+mo+'/'+y:m)}
 function formDateStorage(def,value){if(!formDateField(def)||typeof value!=='string')return value;return value.replace(/\b(\d{2})\/(\d{2})\/(\d{4})\b/g,(m,d,mo,y)=>{const iso=y+'-'+mo+'-'+d;return validDay(iso)?iso:m})}
 function unifiedFieldValue(def,value){
  if(typeof value!=='string')return value;const raw=upperField(def,formDateStorage(def,value));
  if(def.type==='time'){const s=raw.trim();if(!s||/^(NIL|N\/A|\/)$/.test(s))return s;const m=/^([01]?\d|2[0-3]):?([0-5]\d)$/.exec(s);return m?m[1].padStart(2,'0')+':'+m[2]:null}
  if(/^(?:f421_)?b[123](ADL|CHD|INF)$/.test(def.key)){const s=raw.trim();return !s||/^(?:\d+|N\/A|\/|NIL)$/.test(s)?s:null}
  return raw
 }
 function arrivalDelayMinutes(values,prefix){
  const minutes=value=>{
   const m=/^([01]?\d|2[0-3]):?([0-5]\d)(\+)?$/.exec(String(value??'').trim());
   return m?Number(m[1])*60+Number(m[2])+(m[3]?1440:0):null;
  };
  const sta=minutes(values[prefix+'sta']);
  const arrival=minutes(values[prefix+'h5Start'])??minutes(values[prefix+'eta']);
  if(sta===null||arrival===null)return null;
  let delay=arrival-sta;
  if(delay < -720)delay+=1440;
  if(delay > 720&&arrival<1440)delay-=1440;
  return Math.max(0,delay);
 }
 function applyArrivalDelay(defs,previous,next,changed){
  const prefix=defs.has('f421_arrDelayYes')?'f421_':'';
  const yes=prefix+'arrDelayYes',no=prefix+'arrDelayNo',reason=prefix+'arrRemarks',mins=prefix+'arrDelayMins';
  if(!defs.has(yes)||!['sta','eta','h5Start'].some(key=>changed.has(prefix+key)))return;
  const delay=arrivalDelayMinutes(next,prefix),oldDelay=arrivalDelayMinutes(previous,prefix);
  const automaticReason='TÀU VỀ TRỄ';
  const set=(key,value)=>{if(defs.has(key)&&next[key]!==value){next[key]=value;changed.add(key)}};
  if(delay>0){
   set(yes,true);
   if(next[no]===true||next[no]==='OK')set(no,'');
   if(!String(next[reason]??'').trim())set(reason,automaticReason);
   if(!String(next[mins]??'').trim()||previous[reason]===automaticReason&&String(previous[mins])===String(oldDelay))set(mins,String(delay));
  }else if(previous[reason]===automaticReason&&String(previous[mins])===String(oldDelay)&&next[reason]===previous[reason]&&next[mins]===previous[mins]){
   set(yes,'');set(reason,'');set(mins,'');
  }
 }
 function unifiedPatch(definitions,values,patch){const defs=new Map(definitions.map(d=>[d.key,d])),next={...values},changed=new Set(),totals=new Set();
 for(const [key,v] of Object.entries(patch)){const d=defs.get(key);if(!d)continue;const value=unifiedFieldValue(d,v);if(value===null&&v!==null)throw Error('Giá trị không hợp lệ: '+d.label);if(Object.is(next[key],value)||next[key]==null&&value==='')continue;next[key]=value;changed.add(key);const m=/^((?:f421_)?b[123])(ADL|CHD|INF)$/.exec(key);if(m)totals.add(m[1])}
 for(const p of totals){const k=p+'TOTAL';if(!defs.has(k))continue;const a=['ADL','CHD','INF'].map(s=>String(next[p+s]??'').trim());const value=a.every(x=>/^\d+$/.test(x)&&Number.isSafeInteger(Number(x)))&&Number.isSafeInteger(a.reduce((s,x)=>s+Number(x),0))?String(a.reduce((s,x)=>s+Number(x),0)):a.every(x=>x==='N/A')?'N/A':'';if(next[k]!==value){next[k]=value;changed.add(k)}}
 applyArrivalDelay(defs,values,next,changed);
 return {next,changed:[...changed]}}

 // Keep the signed PNG exactly as supplied; bounded per-account decoded-image cache.
 const decodedSignatures=new Map();
 function decodeSignature(src){
  let task=decodedSignatures.get(src);
  if(task){decodedSignatures.delete(src);decodedSignatures.set(src,task);return task}
  const image=new Image();image.src=src;
  task=Promise.resolve().then(async()=>{if(!image.complete||!image.naturalWidth)await image.decode();if(!image.naturalWidth)throw Error('Không đọc được chữ ký.');return image});
  decodedSignatures.set(src,task);while(decodedSignatures.size>8)decodedSignatures.delete(decodedSignatures.keys().next().value);
  task.catch(()=>{if(decodedSignatures.get(src)===task)decodedSignatures.delete(src)});return task
 }
 function updateSignatureCell(cell,v){
  if(!signatureValue(v)){setPaperText(cell,v);return}
  const old=cell.querySelector('img');if(old?.getAttribute('src')===v)return;
  const image=el('img');image.src=v;image.alt='Chữ ký';cell.replaceChildren(image);
  void decodeSignature(v).catch(()=>{})
 }
 function updateEditorStatus(){
  const n=$('v300Page')?.querySelector('.er386-current small');if(n){const label=(completedAt?'✓ ĐÃ HOÀN TẤT':'BẢN NHÁP')+(rev?' · Lần '+rev:'')+(exportedAt?' · ĐÃ XUẤT PDF':'')+(dirty?' · TỰ LƯU':'');if(n.textContent!==label)n.textContent=label}
 }
 function applyFormPatch(patch,checkpoint=false){
  guard();const f=form(),result=unifiedPatch(f.fields,fields,patch);if(!result.changed.length)return [];
  fields=result.next;markEdited();queueLocalDraft(checkpoint);
  const host=$('v300Page'),many=result.changed.length>3,byKey=new Map(),defs=new Map(f.fields.map(d=>[d.key,d]));
  if(many&&host){const keys=new Set(result.changed);for(const cell of host.querySelectorAll('.er371-cell[data-field-key]')){const k=cell.dataset.fieldKey;if(keys.has(k)){if(!byKey.has(k))byKey.set(k,[]);byKey.get(k).push(cell)}}}
  for(const k of result.changed){const def=defs.get(k);if(!def||def.type==='photo')continue;const cells=many?byKey.get(k)||[]:host?.querySelectorAll('.er371-cell[data-field-key="'+CSS.escape(k)+'"]')||[];
   for(const cell of cells){if(def.type==='signature'){updateSignatureCell(cell,fields[k]);continue}const value=def.type==='checkbox'?checkText(fields[k]):String(formDateDisplay(def,fields[k])??'');setPaperText(cell,value);if(def.type==='checkbox'){const pressed=String(fields[k]===true);if(cell.getAttribute('aria-pressed')!==pressed)cell.setAttribute('aria-pressed',pressed)}}
   const n=host?.querySelector('input[data-computed-key="'+CSS.escape(k)+'"]');if(n&&n.value!==String(fields[k]??''))n.value=fields[k]??''
  }updateEditorStatus();return result.changed
 }
 function markEdited(){completedAt=null;exportedAt=null;dirty=true}
 function applyDoc(d){quickRaw={};docId=d.document_id;rev=d.revision;fields={...(d.payload?.fields||{})};completedAt=d.payload?.completed_at||null;exportedAt=d.payload?.exported_at||null;dirty=false;saveState={key:draftIdentity(),phase:'saved',at:d.created_at}}
 function draftIdentity(){return localKey('working',owner,day,flightId,formId)}
 function sessionKey(uid){return localKey('last-session',uid)}
 function recoveryKey(uid,d,f,k,id){return localKey('recovery-points',uid,d,f,k,id)}
 function showSaveState(){
  const phase=saveState.key===draftIdentity()?saveState.phase:'idle',n=$('er500SaveStatus');
  const label=phase==='pending'?'ĐANG TỰ LƯU…':phase==='error'?'CHƯA LƯU ĐƯỢC · THỬ LẠI':phase==='saved'?'ĐÃ LƯU · '+new Date(saveState.at).toLocaleTimeString('vi-VN',{hour12:false,hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'}):'Lưu nháp trên thiết bị';
  for(const e of [n,...document.querySelectorAll('.er500-popup-status')])if(e&&(e.textContent!==label||e.dataset.phase!==phase)){e.textContent=label;e.dataset.phase=phase}
 }
 async function requestDurability(){try{storageDurable=await navigator.storage?.persisted?.();if(!storageDurable)storageDurable=await navigator.storage?.persist?.()}catch{storageDurable=false}const n=$('er500Durability');if(n)n.textContent=storageDurable?'Bộ nhớ được bảo vệ chống tự dọn dẹp. Vẫn cần sao lưu JSON.':'Trình duyệt chưa bảo đảm lưu trữ bền vững. Nên xuất JSON định kỳ.'}
 async function writeDraft(item){
  const db=await localDB();try{await new Promise((resolve,reject)=>{
   let t;try{t=db.transaction('records','readwrite',{durability:'strict'})}catch{t=db.transaction('records','readwrite')}
   const st=t.objectStore('records'),lock=st.get(handLock(item.uid,item.session.day,item.session.flightId));let lockError;lock.onsuccess=()=>{if(lock.result){lockError=Error('Hồ sơ đã khóa giao ca.');t.abort();return}const purged=st.get(purgeDocKey(item.uid,item.snapshot.document_id));purged.onsuccess=()=>{if(purged.result){lockError=Error('Biểu mẫu đã được dọn trên máy. Mở hồ sơ mới.');t.abort();return}const q=st.get(item.key);
   q.onsuccess=()=>{
    const old=q.result,next=item.snapshot;
    if(old&&old.document_id===next.document_id&&old.revision===next.revision&&JSON.stringify([old.fields,old.quick_raw||{}])!==JSON.stringify([next.fields,next.quick_raw||{}])){
     const rk=item.recovery,r=st.get(rk);r.onsuccess=()=>{
      let points=Array.isArray(r.result)?r.result.filter(p=>p&&p.revision===next.revision):[];
      const last=points[0];if(item.checkpoint||!last||Date.parse(next.at)-Date.parse(last.at)>=60000){
       points=[{...old},...points.filter(p=>JSON.stringify(p.fields)!==JSON.stringify(old.fields))].slice(0,3);st.put(points,rk)
      }
     };
    }
    st.put(next,item.key);lanMark(st,item.key);st.put(item.session,sessionKey(item.uid));
   }}};
   t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(lockError||t.error||Error('Không lưu được bản nháp trên thiết bị.'))
  })}finally{db.close()}
 }
 function queueLocalDraft(checkpoint=false){
  if(handViewing())return draftWrites;
  if(!docId||!flightId||!formsActive())return draftWrites;
  const c=guard(),key=draftIdentity(),snapshot={document_id:docId,revision:rev,fields:{...fields},quick_raw:JSON.parse(JSON.stringify(quickRaw)),flight:flightSnapshot(),completed_at:completedAt,exported_at:exportedAt,at:new Date().toISOString()};
  const item={uid:c.userId,key,snapshot,checkpoint,recovery:recoveryKey(c.userId,day,flightId,formId,docId),session:{day,flightId,formId,docId,revision:rev,at:snapshot.at},sequence:++saveSequence};
  pendingDraft=item;const wasPending=saveState.key===key&&saveState.phase==='pending';saveState={key,phase:'pending',at:''};if(!wasPending)showSaveState();
  // Coalesce superseded typing snapshots, never skip explicit checkpoints or another document.
  const superseded=()=>!item.checkpoint&&pendingDraft!==item&&pendingDraft?.key===item.key&&pendingDraft.snapshot.document_id===snapshot.document_id&&pendingDraft.snapshot.revision===snapshot.revision;
  draftWrites=draftWrites.catch(()=>{}).then(async()=>{if(superseded())return false;if(!item.checkpoint){await new Promise(resolve=>setTimeout(resolve,typeof desktopPaperMode==='function'&&desktopPaperMode()?220:60));if(superseded())return false}await writeDraft(item);return true}).then(written=>{
   if(written&&pendingDraft===item){pendingDraft=null;saveState={key,phase:'saved',at:snapshot.at};showSaveState()}
  }).catch(e=>{if(pendingDraft===item){saveState={key,phase:'error',at:''};showSaveState();msg('Chưa tự lưu được bản nháp: '+e.message,true)}});
  return draftWrites
 }
 async function flushDraft(checkpoint=false){
  if(handViewing())return;
  if(!formsActive()||!docId||!flightId||ctx()?.userId!==owner)return;
  activePopup?.capture();
  if(pendingDraft?.key===draftIdentity()&&saveState.phase==='error'||dirty&&saveState.key!==draftIdentity())await queueLocalDraft(checkpoint);
  else await draftWrites;
  if(pendingDraft?.key===draftIdentity()&&saveState.phase==='error')throw Error('Chưa lưu được bản nháp. Thử lưu lại trước khi đóng.')
 }
 async function rememberSession(){if(!docId||!flightId||!formsActive())return;const c=guard();await localRecord(sessionKey(c.userId),{day,flightId,formId,docId,revision:rev,at:new Date().toISOString()})}
 async function resumeSession(auto){
  const c=guard();let saved;try{saved=await localRecord(sessionKey(c.userId))}catch{}
  if(ctx()?.userId!==c.userId||!formsActive()||flightId||docId)return;
  if(saved&&validDay(saved.day)&&(standalone||saved.day===day)&&typeof saved.flightId==='string'&&permittedForm(saved.formId)&&FORMS.some(f=>f.id===saved.formId)){
   day=saved.day;flightId=saved.flightId;formId=saved.formId;resumePending=saved;expanded=true
  }
  await loadCachedFlights(auto);
 }
 async function showRecovery(){
  const c=guard(),id=docId,key=recoveryKey(c.userId,day,flightId,formId,id);
  await flushDraft();const list=(await localRecord(key)||[]).filter(x=>x.document_id===id&&x.revision===rev);
  const d=el('dialog',null,'er371-dialog er500-recovery');document.body.append(d);d.append(el('h3','ĐIỂM KHÔI PHỤC'),el('p','Tối đa 3 điểm gần nhất của bản đang sửa. Khôi phục không sửa các phiên bản đã lưu.'));
  if(!list.length)d.append(el('p','Chưa có điểm khôi phục cho lần sửa này.'));
  for(const p of list){button(new Date(p.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}),async()=>{
   if(!confirm('Khôi phục dữ liệu tại thời điểm này? Nội dung hiện tại sẽ được giữ thành điểm khôi phục.'))return;
   guard();if(docId!==id||p.revision!==rev)throw Error('Hồ sơ đã thay đổi.');
   const existingSerial=formId==='bbbt'?fields.bbbtSerial:null;fields={...p.fields};if(existingSerial)fields.bbbtSerial=existingSerial;quickRaw={...(p.quick_raw||{})};markEdited();await queueLocalDraft(true);if(pendingDraft?.key===draftIdentity())throw Error('Chưa lưu được điểm khôi phục.');
   d.close();render();msg('Đã khôi phục điểm lưu trên máy.')
  },d)}
  button('Đóng',()=>d.close(),d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal()
 }

 async function restoreLocalDraft(){if(!flightId||!docId)return;const c=guard(),d=day,id=flightId,k=formId;await draftWrites;const record=await localRecord(localKey('working',c.userId,d,id,k));if(!record||day!==d||flightId!==id||formId!==k||ctx()?.userId!==c.userId)return;if(record.document_id===docId&&record.revision===rev||record.revision===0&&(!docs.length||resumePending?.docId===record.document_id)){docId=record.document_id;rev=record.revision;fields={...record.fields};quickRaw=record.quick_raw&&typeof record.quick_raw==='object'?Object.fromEntries(Object.entries(record.quick_raw).filter(([k,v])=>form().fields.some(d=>d.key===k&&/TotalBags$/.test(k))&&v&&typeof v.pcs==='string'&&typeof v.kg==='string').map(([k,v])=>[k,{pcs:v.pcs.slice(0,40),kg:v.kg.slice(0,40)}])):{};completedAt=record.completed_at||null;exportedAt=record.exported_at||null;dirty=true;saveState={key:draftIdentity(),phase:'saved',at:record.at};msg('Đã khôi phục bản nháp tự lưu trên máy.')}} 
 function formsActive(){const h=$('v300Page');return mode==='forms'&&!!h&&(standalone||!h.dataset.v370Mode||h.dataset.v370Mode==='ereport')}
 function same(t,uid,d){return formsActive()&&t===serial&&authorized()&&ctx().userId===uid&&day===d}
 async function loadCachedFlights(auto=false){const c=guard(),d=day,t=++serial;const cached=await localRecord(localKey('flights',c.userId,d));if(!same(t,c.userId,d))return;flights=(cached?.flights||[]).filter(f=>f&&f.id!=null&&(f.roster_only===true||f.manual===true||f.id===flightId)).map(f=>({...f,id:String(f.id)}));const local=await rosterRecords(c.userId,[d]);if(!same(t,c.userId,d))return;for(const [k,v] of local){if(k[2]!==d||!['docs','working'].includes(k[0]))continue;const snapshot=k[0]==='working'?v?.flight:(Array.isArray(v)?v.find(x=>x.payload?.flight)?.payload?.flight:null);if(snapshot&&String(snapshot.id)===String(k[3])&&!flights.some(f=>f.id===String(k[3])))flights.push({...snapshot,id:String(k[3])})}flightId=flights.some(f=>f.id===flightId)?flightId:'';if(flightId)flightSource=flights.find(f=>f.id===flightId)?.manual?'manual':'roster';await loadDocs();if(!formsActive()||ctx()?.userId!==c.userId||day!==d)return;if(flightId&&!rosterPending&&await openHandView(c.userId,day,flightId)){expanded=true;resumePending=null;}else if(flightId&&!docId&&!rosterPending){const selected=resumePending&&docs.filter(x=>x.document_id===resumePending.docId).sort((a,b)=>b.revision-a.revision)[0];if(selected)applyDoc(selected);else openLatestOrNew();const newId=!docs.length?docId:'';await restoreLocalDraft();fillDraftRoutes();await prefillAccountName('',!(newId&&docId===newId));await ensureBbbtSerial();if(newId&&docId===newId){queueLocalDraft();await draftWrites}if(resumePending){expanded=true;resumePending=null;await rememberSession()}}else resumePending=null;if((!cached||cached.source!=='roster')&&!flightId&&auto&&!standalone){await loadFlights(false);return}render();const count=flights.filter(f=>f.roster_only===true).length;msg(cached?'ROSTER trên máy · '+count+' chuyến · tải lúc '+new Date(cached.at).toLocaleString('vi-VN'):'Chưa có ROSTER trên máy. Tải ROSTER khi có Internet hoặc bấm TẠO BIỂU MẪU THỦ CÔNG.',!cached||!count);if(cached&&!standalone)void autoPrepareOffline(c,d);if(!standalone&&!docId&&!flightId){if(auto&&cached)void refreshRosterLanding(c,d,serial);scheduleRosterWarm(c)}}
 let offlinePreparing=null;
 const offlineCache='sags-manager-ereport-offline-v5999';
 const offlinePage=()=>new URL('ereport-offline/index.html',document.baseURI);
 function offlineStatus(s){for(const n of document.querySelectorAll('.er389-ready'))n.textContent=s}
 async function waitOfflineWorker(reg){const worker=reg.installing||reg.waiting||reg.active;if(!worker)throw Error('Chưa cài được ứng dụng offline.');if(worker.state==='activated')return;await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{worker.removeEventListener('statechange',done);reject(Error('Tải tài nguyên offline chưa hoàn tất.'))},120000);function done(){if(!['activated','redundant'].includes(worker.state))return;clearTimeout(timeout);worker.removeEventListener('statechange',done);worker.state==='activated'?resolve():reject(Error('Không tải đủ tài nguyên offline.'))}worker.addEventListener('statechange',done);done()})}
 async function warmOffline(){
  if(standalone||!navigator.serviceWorker||!root.caches)throw Error('Trình duyệt không hỗ trợ cài ứng dụng offline.');
  if(offlinePreparing)return offlinePreparing;
  offlinePreparing=(async()=>{offlineStatus('Đang tải tài nguyên offline…');const scope=new URL('ereport-offline/',document.baseURI).href,script=new URL('ereport-offline/sw.js',document.baseURI);
   const cachedShell=await caches.open(offlineCache),existing=await navigator.serviceWorker.getRegistration(scope),existingMain=await navigator.serviceWorker.getRegistration(new URL('./',document.baseURI).href);const pins=['ereport-offline/index.html','v371-ereport-forms.js?v=3.99.1','v510-fds-targets.js?v=5.45','v371-ereport.js?v=5.99.9','manager-ereport.css?v=5.99.8','manager-mobile.css?v=4.1','manager-theme.css?v=5.82&r=5.98','manager-theme.js?v=5.65&r=5.98',...FORMS.flatMap(f=>f.pages.filter(p=>p!==ULD_PHOTO_PAGE).map(p=>p.image))];if(existing?.active?.state==='activated'&&existingMain?.active?.state==='activated'&&(await Promise.all(pins.map(p=>cachedShell.match(new URL(p,document.baseURI).href)))).every(Boolean)){offlineStatus('✓ TÀI NGUYÊN SẴN SÀNG OFFLINE');return true}const reg=await navigator.serviceWorker.register(script,{scope,updateViaCache:'none'}),cache=cachedShell;
   if(!await cache.match(offlinePage().href)&&!reg.installing&&!reg.waiting)await reg.update();
   await waitOfflineWorker(reg);
   const paths=['ereport-offline/index.html','v371-ereport-forms.js?v=3.99.1','v510-fds-targets.js?v=5.45','v371-ereport.js?v=5.99.9','manager-ereport.css?v=5.99.8','manager-mobile.css?v=4.1','manager-theme.css?v=5.82&r=5.98','manager-theme.js?v=5.65&r=5.98',...FORMS.flatMap(f=>f.pages.filter(p=>p!==ULD_PHOTO_PAGE).map(p=>p.image))];
   if(!(await Promise.all(paths.map(p=>cache.match(new URL(p,document.baseURI).href)))).every(Boolean))throw Error('Chưa tải đủ tài nguyên offline.');
   // Root registration allows the usual Manager URL to fall back to the separately scoped offline app.
   const main=await navigator.serviceWorker.register(new URL('manager-offline-sw.js',document.baseURI),{scope:new URL('./',document.baseURI).href,updateViaCache:'none'});await waitOfflineWorker(main);
   try{await navigator.storage?.persist?.()}catch{}
   offlineStatus('✓ TÀI NGUYÊN SẴN SÀNG OFFLINE');return true
  })();try{return await offlinePreparing}finally{offlinePreparing=null}
 }
 let prepareSession=null,offlineConsentDenied='';
 async function autoPrepareOffline(c,d){
  if(standalone||!formAllowed(c)||ctx()?.userId!==c.userId||day!==d||navigator.onLine===false||prepareSession)return prepareSession;
  prepareSession=(async()=>{try{const cached=await localRecord(localKey('flights',c.userId,d));if(!cached||ctx()?.userId!==c.userId||day!==d)return;const p=await localRecord(localKey('offline-profile'));if(p?.userId!==c.userId||p.canEreport!==true){if(offlineConsentDenied===c.userId)return;if(!confirm('Cho phép tự sử dụng EREPORT khi mất Internet trên trình duyệt này? Chỉ cấp quyền trên thiết bị cá nhân/được kiểm soát. Người dùng chung trình duyệt có thể đọc dữ liệu offline.')){offlineConsentDenied=c.userId;offlineStatus('Dữ liệu lưu trên máy · chưa cấp quyền mở lại khi mất mạng.');return}}
    await warmOffline();if(ctx()?.userId!==c.userId||day!==d||!formAllowed(ctx()))return;await cachePersonal(c);await rememberedAccountName(c);if(ctx()?.userId!==c.userId||day!==d)return;await localRecord(localKey('offline-profile'),{userId:c.userId,role:c.role,day:d,accountCode:c.accountCode||'',canCbtt:permittedForm('fsags54'),canEreport:true});try{await requestBbbtRange(c)}catch(e){msg('SERI BBBT: '+e.message,true)}offlineStatus('✓ SẴN SÀNG OFFLINE · dữ liệu trên máy');
   }catch(e){offlineStatus('Chưa sẵn sàng mở lại offline: '+e.message)}})();try{return await prepareSession}finally{prepareSession=null}
 }
 async function openOffline(){try{const p=await localRecord(localKey('offline-profile'));if(!p||!(p.canEreport===true||p.canEreport===undefined&&['ADMIN','DH'].includes(p.role))||!p.userId||!validDay(p.day))throw Error('Chưa chuẩn bị E-REPORT offline. Mở Manager khi có mạng, tải ROSTER và cho phép sử dụng offline.');offlineContext={userId:p.userId,role:p.role,day:p.day,accountCode:p.accountCode||'',canCbtt:p.canCbtt===true,canEreport:true};startLan();render()}catch(e){const host=$('v300Page');if(host)host.textContent=e.message}}
 async function closeOffline(){if(!discard())return;await flushDraft();await localRecord(localKey('offline-profile'),null);offlineContext=null;decodedSignatures.clear();stopSharedPages();$('v300Page').textContent='Đã khóa lối mở offline. Dữ liệu đã lưu vẫn còn trên máy. Mở lại qua Manager khi có mạng.'}

 async function allRows(make){let out=[];for(let i=0;i<10000;i+=500){const {data,error}=await make().range(i,i+499);if(error)throw error;out.push(...(data||[]));if((data||[]).length<500)return out}throw Error('Vượt giới hạn truy vấn; chưa hoàn thành.')}

 // Separate source: DAILY_ROSTER, never rewrite ops_flights or create a form from import.

 // Planning-only whitelist: no actual movement, PAX, baggage or cargo.
 function rosterPlanSource(row,get,ad,dd){
  const clean=k=>String(get(row,k)??'').trim().slice(0,160);
  return {arrival_date:ad||'',departure_date:dd||'',eta:rosterEstimatedClock(get(row,'eta')),etd:rosterEstimatedClock(get(row,'etd')),booking:clean('booking'),flight_type:clean('flighttype')};
 }
 function rosterEstimatedClock(raw){
  if(raw==null||String(raw).trim()==='')return '';
  if(typeof raw==='number'&&raw>=0&&raw<1){const n=Math.round(raw*1440);return n<1440?rosterPlannedMinutes(n):''}
  const m=/^([01]?\d|2[0-3]):?([0-5]\d)(\+)?$/.exec(String(raw).trim().padStart(4,'0'));return m?m[1].padStart(2,'0')+':'+m[2]+(m[3]?'+':''):''
 }
 function rosterPlannedMinutes(n,plus=false){return Number.isInteger(n)&&n>=0&&n<2880?String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+(plus&&n>=1440?'+':''):''}
 function rosterPlanDate(f,side){const saved=f.roster_plan?.[side==='DEP'?'departure_date':'arrival_date'];if(/^\d{4}-\d{2}-\d{2}$/.test(saved||''))return saved;
  const n=side==='DEP'?f.std_min:f.sta_min;if(!/^\d{4}-\d{2}-\d{2}$/.test(f.service_date||'')||!Number.isInteger(n)||n<0||n>=2880)return '';
  return new Date(Date.parse(f.service_date+'T00:00:00Z')+(n>=1440?86400000:0)).toISOString().slice(0,10)
 }
 function rosterRegistration(f,k){
  const key={fsags421:'f421_regn',fsags423:'regn',fsags551:'f551_regn',fsags54:'FSAGS54_acReg',fsags94:'clc94_acReg',tvj_gof_035:'acRegistration',bbbt:'bbbtRegn'}[k];
  const value=String(f?.aircraft_reg??'').trim().toUpperCase();
  return key&&value&&!/^(?:NIL|N\/?A|TBD|[-/]+)$/.test(value)?{[key]:value}:{}
 }
 function rosterPrefill(f,k){
  if(!f?.roster_only)return {};const p=f.roster_plan||{},arr=!!f.arrival,dep=!!f.departure,out=rosterRegistration(f,k);
  const put=(key,v)=>{if(v!==''&&v!==null&&v!==undefined)out[key]=String(v)};
  const bay=/^\d+$/.test(String(f.bay??''))?String(f.bay):'',date=rosterPlanDate(f,arr?'ARR':'DEP')||f.service_date,depDate=rosterPlanDate(f,dep?'DEP':'ARR')||date;
  if(['fsags421','fsags423','fsags551'].includes(k)){
   const pre=k==='fsags421'?'f421_':k==='fsags551'?'f551_':'',set=(key,v)=>put(pre+key,v),textTimes=k!=='fsags551',est=v=>textTimes?rosterEstimatedClock(v):rosterEstimatedClock(v).replace(/\+$/,'');
   set('date',date);if(arr){set('sta',rosterPlannedMinutes(f.sta_min,textTimes));set('eta',est(p.eta));}if(dep){set('std',rosterPlannedMinutes(f.std_min,textTimes));set('etd',est(p.etd));}
   if(k==='fsags551')set('bay',bay);else{if(arr)set('bayBefore',bay);if(dep){set('bayAfter',bay);const b=/^(\d{1,5})\s*\/\s*(\d{1,5})\s*\/\s*(\d{1,5})$/.exec(String(p.booking??'').trim());if(b){set('bookingF',Number(b[1]));set('bookingC',Number(b[2]));set('bookingY',Number(b[3]));}}}
  }else if(k==='tvj_gof_035'){
   put('date',date);if(arr){put('sta',rosterPlannedMinutes(f.sta_min,true));put('eta',rosterEstimatedClock(p.eta))}if(dep){put('std',rosterPlannedMinutes(f.std_min,true));put('etd',rosterEstimatedClock(p.etd))}put('parkingPosition',bay)
  }else if(k==='fsags54'||k==='fsags94'){
   const pre=k==='fsags54'?'FSAGS54_':'clc94_';if(depDate)put(pre+'flightDate',[f.departure||f.arrival,depDate].filter(Boolean).join(' / '))
  }else if(k==='bbbt')put('bbbtDateText',date);
  return out
 }
 function rosterBlankPatch(current,flight,k,definitions){
  const valid=new Set(definitions.map(d=>d.key));return Object.fromEntries(Object.entries(rosterPrefill(flight,k)).filter(([key,v])=>valid.has(key)&&v!==''&&(current[key]==null||current[key]==='')))
 }
 function renderRosterPlan(host,f){
  if(!f?.roster_only)return;const p=f.roster_plan||{},box=el('details',null,'er526-roster-ref');box.append(el('summary','THÔNG TIN KẾ HOẠCH ROSTER'));host.append(box);
  const grid=el('div',null,'er526-roster-grid');box.append(grid);
  const add=(label,value)=>{if(value==null||String(value).trim()==='')return;const d=el('div');d.append(el('small',label),el('strong',String(value)));grid.append(d)};
  add('AC REG ROSTER',f.aircraft_reg);const expectedReg=rosterRegistration(f,formId);for(const [key,reg] of Object.entries(expectedReg))if(fields[key]&&String(fields[key]).replace(/[^A-Z0-9]/gi,'').toUpperCase()!==reg.replace(/[^A-Z0-9]/gi,'').toUpperCase())box.append(el('p','AC REG biểu mẫu khác ROSTER ('+fields[key]+' / '+reg+'). Kiểm tra đăng bạ thực tế.','er20-reg-warning'));
  add('Ngày ARR',f.arrival?rosterPlanDate(f,'ARR'):'');add('Ngày DEP',f.departure?rosterPlanDate(f,'DEP'):'');add('ĐH / LD / LS',rosterLabel(f));add('STA',rosterPlannedMinutes(f.sta_min,true));add('STD',rosterPlannedMinutes(f.std_min,true));add('ETA',p.eta);add('ETD',p.etd);add('Booking F/C/Y',p.booking);add('FlightType',p.flight_type);
  box.append(el('small','Chỉ dữ liệu kế hoạch. '+(f.roster_plan?'':'Cập nhật ROSTER để nhận ETA/ETD/Booking/FlightType.')));
  button('BỔ SUNG Ô TRỐNG TỪ ROSTER',async()=>{const c=guard(),id=docId,k=formId;const patch=rosterBlankPatch(fields,f,k,form().fields);if(!Object.keys(patch).length){msg('Không có ô trống phù hợp từ ROSTER.');return}if(!confirm('Bổ sung '+Object.keys(patch).length+' ô kế hoạch đang trống? Không ghi đè dữ liệu đã nhập.'))return;if(docId!==id||formId!==k||guard().userId!==c.userId)return;const changed=applyFormPatch(patch,true);await flushDraft();render();msg('Đã bổ sung '+changed.length+' ô kế hoạch từ ROSTER.')},box)
 }
 function rosterDate(value){const s=String(value??'').trim(),months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];let y,m,d,a;
  if((a=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s))){y=+a[1];m=+a[2];d=+a[3]}
  else if((a=/^(\d{1,2})-([a-z]{3})-(\d{2}|\d{4})$/i.exec(s))){d=+a[1];m=months.indexOf(a[2].toLowerCase())+1;y=+a[3]}
  else if((a=/^([a-z]{3})\s+(\d{1,2}),\s*(\d{2}|\d{4})$/i.exec(s))){m=months.indexOf(a[1].toLowerCase())+1;d=+a[2];y=+a[3]}
  else if(typeof value==='number'&&value>=40000&&value<=90000)return new Date(Date.UTC(1899,11,30)+Math.floor(value)*86400000).toISOString().slice(0,10);
  else return '';if(y<100)y+=2000;if(m<1||m>12||d<1||d>31)return '';const t=new Date(Date.UTC(y,m-1,d));return t.getUTCMonth()===m-1&&t.getUTCDate()===d?t.toISOString().slice(0,10):''
 }
 function rosterTime(raw,date,day){if(raw==null||raw==='')return null;const s=String(raw).trim(),m=/^(\d{1,2}):?(\d{2})(\+)?$/.exec(s.padStart(4,'0'));let minute;if(typeof raw==='number'&&raw>=0&&raw<1)minute=Math.round(raw*1440);else if(m&&+m[1]<24&&+m[2]<60)minute=+m[1]*60+ +m[2];else return null;const offset=(Date.parse(date+'T00:00:00Z')-Date.parse(day+'T00:00:00Z'))/86400000;if(!Number.isInteger(offset)||offset<0||offset>1||(m?.[3]&&offset!==1))return null;return minute+offset*1440}
 // Match source by headers, not a filename or tab name. Keep the full DAILY_ROSTER contract.
 function rosterHeader(value){
  const raw=String(value??'').trim().toLowerCase(),key=raw.replace(/[^a-z0-9]/g,'');
  const aliases={acreg:'acregno',acregno:'acregno',acregn:'acregno',acregistration:'acregno',aircraftreg:'acregno',aircraftregistration:'acregno',registration:'acregno',aircraft:'actype',aircrafttype:'actype',grndcor:'grnd_cor',grndld:'grnd_ld',grndls:'grnd_ls',con:'chockon',coff:'chockoff'};
  return aliases[key]||key;
 }
 function rosterHeaderIndex(rows,required){return rows.findIndex(r=>{const h=r.map(rosterHeader);return required.every(k=>h.includes(k))})}
 const ROSTER_DAILY_COLUMNS=['flightno','arrflightdate','depflightdate','route','grnd_cor','grnd_ld','grnd_ls','sta','std','acregno','actype','parkingbay'];
 function rosterReportDay(rows,header,day){
  const found=new Set();for(const r of rows.slice(0,header))for(let i=0;i<r.length;i++)if(rosterHeader(r[i])==='date'){const v=rosterDate(r[i+1]);if(v)found.add(v)}
  const reportDay=found.size===1?[...found][0]:'';
  if(reportDay!==day)throw Error('Ngày ROSTER '+(reportDay||'không xác định')+' khác ngày đang chọn '+day+'.');return reportDay
 }
 // A marked charter may use its registration as the flight number (e.g. ##N889CJ).
 function rosterValidNumber(x,charter){return /^(?:[A-Z]{3}|[A-Z0-9]{2})\d+[A-Z]?$/.test(x)||!!charter&&/^(?=.*[A-Z])(?=.*\d)[A-Z0-9][A-Z0-9-]{2,11}$/.test(x)}
 function parseDailyRoster(rows,day){
  const norm=rosterHeader,header=rosterHeaderIndex(rows,ROSTER_DAILY_COLUMNS);
  if(header<0)throw Error('Không đúng mẫu DAILY_ROSTER.');
  rosterReportDay(rows,header,day);
  const h=rows[header].map(norm),get=(r,k)=>r[h.indexOf(k)],out=[],issues=[],seen=new Set(),dups=new Set(),name=x=>String(x??'').trim().slice(0,500);
  for(let i=header+1;i<rows.length;i++){
   const r=rows[i],raw=name(get(r,'flightno'));if(!raw)continue;const ad=rosterDate(get(r,'arrflightdate')),dd=rosterDate(get(r,'depflightdate')),pair=!!ad&&!!dd;
   const tokens=raw.replace(/##/g,' ').trim().toUpperCase().split(/[\s/]+/).filter(Boolean).map(x=>x.replace(/\.$/,'')),prefix=tokens[0]?.match(/^([A-Z]{3}|[A-Z0-9]{2})\d+[A-Z]?$/)?.[1];
   if(tokens.length===2&&/^\d+[A-Z]?$/.test(tokens[1])&&prefix)tokens[1]=prefix+tokens[1];
   const route=name(get(r,'route')).toUpperCase().replace(/\s/g,'').split('-'),validNo=x=>rosterValidNumber(x,raw.includes('##'));
   const sta=ad?rosterTime(get(r,'sta'),ad,day):null,std=dd?rosterTime(get(r,'std'),dd,day):null;
   if(!tokens.every(validNo)||tokens.length!==(pair?2:1)||(!ad&&!dd)||route.length!==(pair?3:2)||(pair?route[1]!=='CXR':ad?route[1]!=='CXR':route[0]!=='CXR')||!route.every(x=>/^[A-Z]{3}$/.test(x))||(ad&&sta==null)||(dd&&std==null)){
    issues.push('Dòng '+(i+1)+' '+raw+': chưa xác định đúng chuyến/ngày/chặng/giờ');continue
   }
   const arrival=ad?tokens[0]:'',departure=dd?tokens[pair?1:0]:'',arrival_route=ad?route.slice(0,2).join('-'):'',departure_route=dd?route.slice(-2).join('-'):'';
   const id='roster-'+[day,ad||'-',dd||'-',arrival||'-',departure||'-',arrival_route||'-',departure_route||'-'].join('_');
   if(seen.has(id)){dups.add(id);issues.push('Trùng cặp ROSTER '+raw);continue}seen.add(id);
   const bayText=name(get(r,'parkingbay'));
   const chocked=['chockon','chockoff'].some(key=>{const v=get(r,key);return !!rosterEstimatedClock(typeof v==='string'?v.trim().replace(/^(\d{1,2}:\d{2}):[0-5]\d$/,'$1'):v)});
   out.push({id,service_date:day,...(chocked?{chocked:true}:{}),roster_only:true,...(raw.includes('##')?{charter:true}:{}),arrival,departure,arrival_route,departure_route,sta_min:sta,std_min:std,aircraft_reg:name(get(r,'acregno')).toUpperCase(),aircraft_type:name(get(r,'actype')),bay:/^\d+$/.test(bayText)?+bayText:bayText,roster_names:{cor:name(get(r,'grnd_cor')),ld:name(get(r,'grnd_ld')),ls:name(get(r,'grnd_ls'))},roster_plan:rosterPlanSource(r,get,ad,dd)})
  }
  const assignments=out.filter(x=>!dups.has(x.id));if(!assignments.length)throw Error('ROSTER không có chuyến hợp lệ.');return {assignments,issues}
 }
 // SAGS MIS ARRIVAL/DEPARTURE reports contain one direction, no roster staff.
 // Translate only planned fields into the existing canonical parser; preserve row references.
 function operationalRosterSide(rows){
  const required=['flightno','route','acregno','actype','parkingbay'];
  const arr=rosterHeaderIndex(rows,[...required,'sta']),dep=rosterHeaderIndex(rows,[...required,'std']);
  return arr>=0&&dep<0?'ARR':dep>=0&&arr<0?'DEP':'';
 }
 function parseOperationalRoster(rows,day,side){
  const arrival=side==='ARR',timeKey=arrival?'sta':'std',estimate=arrival?'eta':'etd';
  const header=rosterHeaderIndex(rows,['flightno','route','acregno','actype','parkingbay',timeKey]);
  if(header<0)throw Error('Không đúng mẫu lịch '+side+'.');
  const reportDay=rosterReportDay(rows,header,day),tomorrow=new Date(Date.parse(reportDay+'T00:00:00Z')+86400000).toISOString().slice(0,10);
  const h=rows[header].map(rosterHeader),get=(r,k)=>r[h.indexOf(k)]??'';
  const canon=[...ROSTER_DAILY_COLUMNS,'eta','etd','booking','flighttype','chockon','chockoff'];
  const normalized=rows.slice(0,header).concat([canon]);
  for(const r of rows.slice(header+1)){
   const clock=get(r,timeKey),date=String(clock).trim().endsWith('+')?tomorrow:reportDay;
   const values={flightno:get(r,'flightno'),route:get(r,'route'),acregno:get(r,'acregno'),actype:get(r,'actype'),parkingbay:get(r,'parkingbay'),flighttype:get(r,'flighttype'),booking:get(r,'booking'),chockon:arrival?get(r,'chockon'):'',chockoff:arrival?'':get(r,'chockoff')};
   values[arrival?'arrflightdate':'depflightdate']=date;values[timeKey]=clock;values[estimate]=get(r,estimate);
   normalized.push(canon.map(k=>values[k]??''));
  }
  return parseDailyRoster(normalized,day)
 }
 function parseRosterWorkbook(book,xlsx,day){
  const sheets=(book.SheetNames||[]).map(name=>({name,rows:xlsx.utils.sheet_to_json(book.Sheets[name],{header:1,raw:true,defval:'',blankrows:true})}));
  const named=sheets.filter(x=>rosterHeader(x.name)==='dailyroster');if(named.length>1)throw Error('Có nhiều sheet DAILY_ROSTER.');
  const daily=named.length?named:sheets.filter(x=>rosterHeaderIndex(x.rows,ROSTER_DAILY_COLUMNS)>=0);
  if(daily.length>1)throw Error('Có nhiều sheet đủ cấu trúc DAILY_ROSTER; chỉ chọn một.');
  if(daily.length===1)return {...parseDailyRoster(daily[0].rows,day),source:'daily',sheetNames:[daily[0].name]};
  const operational=sheets.map(x=>({...x,side:operationalRosterSide(x.rows)})).filter(x=>x.side);
  if(!operational.length)throw Error('Không tìm thấy mẫu DAILY_ROSTER hoặc bảng ARRIVAL/DEPARTURE có đủ cột chuyến, chặng, giờ, đăng bạ, loại tàu và bãi đỗ.');
  if(new Set(operational.map(x=>x.side)).size!==operational.length)throw Error('Nhiều sheet cùng hướng ARRIVAL hoặc DEPARTURE; chưa xác định được nguồn.');
  const assignments=[],issues=[];
  for(const sh of operational){const p=parseOperationalRoster(sh.rows,day,sh.side);assignments.push(...p.assignments);issues.push(...p.issues.map(x=>sh.name+': '+x))}
  return {assignments,issues,source:'operations',sheetNames:operational.map(x=>x.name)}
 }
 // Partial movement imports never replace the ROSTER snapshot. They do not
 // create fictitious staff/turnarounds, delete existing flights or rename IDs.
 function mergeOperationalRoster(existing,incoming,day){
  if(!Array.isArray(existing))throw Error('Không đọc được ROSTER hiện tại; chưa lưu.');
  const result=existing.slice(),present=v=>v!==null&&v!==undefined&&String(v).trim()!=='';
  let inserted=0,matched=0;
  for(const f of incoming){
   const side=f.arrival?'ARR':'DEP',arrival=side==='ARR',number=arrival?'arrival':'departure',route=arrival?'arrival_route':'departure_route',minutes=arrival?'sta_min':'std_min',date=arrival?'arrival_date':'departure_date',eta=arrival?'eta':'etd';
   const sameFlight=result.map((v,i)=>({v,i})).filter(({v})=>v?.service_date===day&&v[number]===f[number]&&rosterPlanDate(v,side)===rosterPlanDate(f,side));
   const exact=sameFlight.filter(({v})=>v[route]===f[route]);
   if(exact.length>1||!exact.length&&sameFlight.length)throw Error('Chuyến '+f[number]+' có chặng/cặp ROSTER khác hoặc không duy nhất. Kiểm tra trước khi lưu.');
   if(!exact.length){if(result.some(v=>v?.id===f.id))throw Error('Trùng mã ROSTER '+f[number]);result.push(f);inserted++;continue}
   const {v:old,i}=exact[0],plan={...(old.roster_plan||{})};if(!present(plan[date]))plan[date]=f.roster_plan[date];
   // The assigned DAILY_ROSTER is authoritative; fill missing fields only.
   for(const k of [eta,...(arrival?[]:['booking']),'flight_type'])if(!present(plan[k])&&present(f.roster_plan[k]))plan[k]=f.roster_plan[k];
   const next={...old,roster_plan:plan};for(const k of [minutes,'aircraft_reg','aircraft_type','bay'])if(!present(next[k])&&present(f[k]))next[k]=f[k];
   if(f.charter)next.charter=true;
   if(f.chocked&&!old[arrival?'departure':'arrival'])next.chocked=true;
   result[i]=next;matched++;
  }
  if(result.length>1000)throw Error('ROSTER vượt 1.000 chuyến; chưa lưu.');
  return {assignments:result,inserted,matched}
 }
 function rosterLabel(f){const x=f?.roster_names||{};return [...(f?.charter?[['##','CHARTER']]:[]),['ĐH',x.cor],['LD',x.ld],['LS',x.ls]].filter(([,v])=>v).map(([k,v])=>k+': '+v).join(' · ')}
 function rosterAccountPrefix(v){return String(v??'').trim().toUpperCase().split(/[^A-Z0-9]+/)[0]||''}
 function rosterPersonalMatch(f,account){const code=rosterAccountPrefix(account);return !!code&&!!f?.roster_only&&['ld','cor','ls'].some(k=>String(f.roster_names?.[k]??'').trim().toUpperCase()===code)}
 function rosterVisibleFlights(list,account,showAll,selected=''){return list.filter(f=>showAll||!f.roster_only||f.id===selected||rosterPersonalMatch(f,account))}
 function allowedFlightSource(f,source,selected=''){return !!f&&(f.id===selected||(source==='manual'?f.manual===true:f.roster_only===true))}
 const ERP_ROSTER_TTL=5*60*1000,rosterFetches=new Map(),rosterChecks=new Map(),rosterWarmScheduled=new Set();
 const nextDay=()=>{const t=new Date(localDay()+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+1);return t.toISOString().slice(0,10)};
 const rosterOwnerActive=c=>formAllowed(ctx())&&ctx()?.userId===c.userId;
 async function updateRosterCache(c,d,roster){
  const db=await localDB();try{return await new Promise((resolve,reject)=>{
   const tx=db.transaction('records','readwrite'),st=tx.objectStore('records'),key=localKey('flights',c.userId,d),q=st.get(key);let result;
   q.onsuccess=()=>{if(!rosterOwnerActive(c)){tx.abort();return}const old=q.result,manual=(old?.flights||[]).filter(f=>f?.manual===true),next=[...roster,...manual];
    const changed=old?.source!=='roster'||JSON.stringify(old.flights)!==JSON.stringify(next);
    result={changed,record:changed?{source:'roster',flights:next,at:new Date().toISOString()}:old};
    if(changed){st.put(result.record,key);lanMark(st,key)}
   };tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Phiên hoặc bộ nhớ ROSTER đã thay đổi.'))
  })}finally{db.close()}
 }
 async function refreshRosterCache(c,d,force=false,shouldFetch=()=>true){
  if(standalone||!rosterOwnerActive(c)||!shouldFetch()||!validDay(d)||navigator.onLine===false||!c.db)return null;
  const key=localKey('flights',c.userId,d);
  if(rosterFetches.has(key))return rosterFetches.get(key);
  const job=(async()=>{
   const old=await localRecord(key);
   if(!force&&old?.source==='roster'&&Date.now()-Math.max(rosterChecks.get(key)||0,Date.parse(old.at)||0)<ERP_ROSTER_TTL)return {changed:false,record:old};
   if(!rosterOwnerActive(c)||!shouldFetch())return null;
   const rr=await c.db.from('ops_ereport_roster').select('assignments').eq('service_date',d).maybeSingle();
   if(rr.error)throw rr.error;if(!rosterOwnerActive(c))return null;
   const result=await updateRosterCache(c,d,usableRoster(rr.data?.assignments,d));rosterChecks.set(key,Date.now());return result
  })();rosterFetches.set(key,job);try{return await job}finally{if(rosterFetches.get(key)===job)rosterFetches.delete(key)}
 }
 // Once per idle landing/login, no polling and never fetch more days while editing.
 function scheduleRosterWarm(c,login=false){
  if(standalone||!formAllowed(c)||navigator.onLine===false||rosterWarmScheduled.has(c.userId))return;
  rosterWarmScheduled.add(c.userId);setTimeout(async()=>{
   // Cancel delayed list work as soon as the user navigates away, starts editing,
   // opens a dialog, or views storage. Login warming is allowed on the home screen.
   const safe=()=>rosterOwnerActive(c)&&!busy&&!storageView()&&document.visibilityState!=='hidden'&&!document.querySelector('dialog[open]')&&(login||formsActive())&&!(formsActive()&&docId&&expanded);
   try{if(!safe())return;
    const dates=login?[localDay(),nextDay()]:[nextDay()];
    for(const d of dates){if(!safe())break;try{await refreshRosterCache(c,d,false,safe)}catch{}}
   }finally{rosterWarmScheduled.delete(c.userId)}
  },700)
 }
 async function refreshRosterLanding(c,d,t){
  try{const refreshed=await refreshRosterCache(c,d,false,()=>same(t,c.userId,d)&&!flightId&&!docId&&!busy);if(refreshed?.changed&&same(t,c.userId,d)&&!flightId&&!docId)await loadCachedFlights(false)}
  catch(e){if(same(t,c.userId,d)&&!flightId&&!docId)msg('Không cập nhật được ROSTER · giữ dữ liệu trên máy.',true)}
 }
 function usableRoster(rows,day){return Array.isArray(rows)?rows.filter(f=>f&&f.roster_only===true&&f.service_date===day&&typeof f.id==='string'&&f.id.startsWith('roster-')&&(f.arrival||f.departure)).slice(0,1000):[]}
 async function rosterLibrary(){if(root.XLSX)return;await new Promise((resolve,reject)=>{const s=el('script');s.src='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';s.onload=resolve;s.onerror=()=>reject(Error('Không tải được thư viện đọc Excel.'));document.head.append(s)});if(!root.XLSX)throw Error('Chưa có thư viện Excel.')}
 function rosterWriteAllowed(c,offline=false){return !offline&&!!c&&c.role==='ADMIN'&&formAllowed(c)}
 function importRoster(){
  const c=guard(),d=day;if(!rosterWriteAllowed(c,standalone))throw Error('Chỉ ADMIN có quyền EREPORT được đổ ROSTER.');
  const dlg=el('dialog',null,'er371-dialog er525-roster');document.body.append(dlg);dlg.append(el('h3','ĐỔ ROSTER · '+d),el('p','Chọn Excel DAILY_ROSTER hoặc ARRIVAL / DEPARTURE. File lịch theo hướng chỉ bổ sung chuyến/kế hoạch, giữ nguyên phân công, cặp chuyến và lịch gốc.'));
  const file=input('file','');file.accept='.xlsx,.xls';dlg.append(file);const status=el('p');dlg.append(status);let parsed=null;
  const preview=el('div',null,'er525-preview');dlg.append(preview);const actions=row(dlg);button('ĐÓNG',()=>dlg.close(),actions);
  const publish=button('LƯU ROSTER',async()=>{
   const p=parsed,valid=()=>day===d&&ctx()?.userId===c.userId&&rosterWriteAllowed(ctx(),standalone)&&dlg.isConnected;
   if(!p||p.issues.length||!valid())throw Error('File, ngày hoặc quyền ADMIN đã thay đổi.');
   if(!confirm('Lưu '+p.assignments.length+' chuyến ROSTER ngày '+d+'? '+(p.source==='operations'?'Chỉ bổ sung lịch, giữ các phân công và chuyến đang có.':'Thay danh sách ROSTER ngày này, không thay lịch gốc.')))return;
   publish.disabled=true;file.disabled=true;
   try{
    if(!valid())throw Error('Không còn quyền ADMIN hoặc đã đổi ngày.');
    let count=p.assignments.length;
    if(p.source==='operations'){
     const previous=await c.db.from('ops_ereport_roster').select('assignments,updated_at').eq('service_date',d).maybeSingle();if(previous.error)throw previous.error;if(!valid())throw Error('Đã đổi ngày hoặc quyền ADMIN.');
     const merged=mergeOperationalRoster(previous.data?previous.data.assignments:[],p.assignments,d),values={service_date:d,assignments:merged.assignments,updated_by:c.userId,updated_at:new Date().toISOString()};
     // Compare-and-set prevents a partial import losing another admin's recent changes.
     if(previous.data){
      let update=c.db.from('ops_ereport_roster').update(values).eq('service_date',d);
      update=previous.data.updated_at==null?update.is('updated_at',null):update.eq('updated_at',previous.data.updated_at);
      const saved=await update.select('service_date').maybeSingle();if(saved.error)throw saved.error;if(!saved.data)throw Error('ROSTER vừa được thay đổi bởi phiên khác. Bấm lưu lại để đọc dữ liệu mới.');
     }else{
      const saved=await c.db.from('ops_ereport_roster').insert(values);if(saved.error)throw saved.error;
     }
     count=merged.assignments.length;
    }else{
     const {error}=await c.db.from('ops_ereport_roster').upsert({service_date:d,assignments:p.assignments,updated_by:c.userId,updated_at:new Date().toISOString()},{onConflict:'service_date'});if(error)throw error;
    }
    dlg.close();if(!formsActive()||ctx()?.userId!==c.userId||day!==d)return;flightSource='roster';if(p.source==='operations')showAllRoster=true;await loadFlights();msg('Đã lưu ROSTER · '+count+' chuyến.'+(p.source==='operations'?' File lịch không có phân công; xem TẤT CẢ CHUYẾN BAY.':' Nhân viên tự nhận khi mở MY FLIGHT hoặc bấm làm mới.'));
   }catch(e){status.textContent=e.message;publish.disabled=false;file.disabled=false}
  },actions);publish.disabled=true;
  let seq=0;file.onchange=async()=>{const ticket=++seq;parsed=null;publish.disabled=true;preview.replaceChildren();try{
   const selected=file.files[0];if(!selected)return;if(selected.size>10*1024*1024)throw Error('File vượt 10 MB');await rosterLibrary();const book=root.XLSX.read(await selected.arrayBuffer(),{type:'array',cellDates:false}),p=parseRosterWorkbook(book,root.XLSX,d);
   if(seq!==ticket||!dlg.isConnected)return;parsed=p;status.textContent=p.sheetNames.join(' + ')+' · '+p.assignments.length+' chuyến hợp lệ · '+p.issues.length+' dòng cần kiểm tra';
   if(p.source==='operations')preview.append(el('p','File lịch theo hướng không có ĐH/LD/LS. Giữ phân công đã có, chuyến mới chưa phân công.'));
   for(const e of p.issues)preview.append(el('p',e));
   for(const x of p.assignments.slice(0,8))preview.append(el('p',[x.arrival,x.departure].filter(Boolean).join('/')+' · '+(rosterLabel(x)||'Chưa phân công')));
   publish.disabled=p.issues.length>0;if(p.issues.length)status.textContent+=' · sửa file trước khi lưu';
  }catch(e){if(seq===ticket&&dlg.isConnected)status.textContent=e.message}};
  dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal()
 }
 async function loadFlights(force=true){if(standalone)return loadCachedFlights();const c=guard(),ticket=++serial,d=day;if(!validDay(d))throw Error('Ngày không hợp lệ.');try{msg('Đang cập nhật ROSTER ngày '+d+'…');await refreshRosterCache(c,d,force);if(!same(ticket,c.userId,d))return;await loadCachedFlights();void autoPrepareOffline(c,d)}catch(e){if(!same(ticket,c.userId,d))return;try{await loadCachedFlights()}catch(localError){msg('Không mở được dữ liệu trên máy: '+localError.message,true);return}msg('Không cập nhật được ROSTER: '+(e.message||String(e))+'. Giữ dữ liệu trên máy (nếu có).',true)}}
 async function loadDocs(){docs=[];if(!flightId)return;const c=guard(),id=flightId,k=formId,d=day,t=++serial;const data=await localRecord(localKey('docs',c.userId,d,id,k));if(!same(t,c.userId,d)||flightId!==id||formId!==k)return;docs=(data||[]).slice().sort((a,b)=>b.revision-a.revision||b.created_at.localeCompare(a.created_at))}
 // V4.8: source route comes from the downloaded flight record, never from flight-number inference.
 function routeFields(f,k){
  const split=raw=>{const p=String(raw??'').trim().toUpperCase().split(/\s*[-–—→−]\s*/);return p.length===2&&p.every(x=>/^[A-Z]{3}$/.test(x))?p:null};
  const from=split(f?.arrival_route),to=split(f?.departure_route);
  const inbound=from?.[1]==='CXR'?from:null,outbound=to?.[0]==='CXR'?to:null;
  if(['fsags421','fsags423','fsags551'].includes(k)){
   const pre=k==='fsags421'?'f421_':k==='fsags551'?'f551_':'',v={};
   if(inbound)v[pre+'route1']=inbound[0];
   if((inbound||outbound)&&k!=='fsags551')v[pre+'route2']='CXR';
   if(outbound)v[pre+'route3']=outbound[1];
   return v;
  }
  // These forms have a single routing/sector box. Retain the source leg text.
  const a=String(f?.arrival_route??'').trim(),d=String(f?.departure_route??'').trim(),both=[...new Set([a,d].filter(Boolean))].join(' / ');
  const key={bbbt:'bbbtRoute',tvj_gof_035:'routing',fsags54:'FSAGS54_sector',fsags94:'clc94_sector'}[k];
  const val=['fsags54','fsags94'].includes(k)?d||a:both;
  return key&&val?{[key]:val}:{};
 }
 function fillMissingRoutes(current,flight,k){
  const next={...current};for(const [key,value] of Object.entries(routeFields(flight,k)))if(!Object.prototype.hasOwnProperty.call(next,key))next[key]=value;
  return next;
 }
 function fillDraftRoutes(){
  if(completedAt||exportedAt||!flightId||!docId)return;
  const source=flights.find(x=>x.id===flightId),next=fillMissingRoutes(fields,source,formId);
  if(source?.roster_only&&!form().fields.some(d=>d.type==='signature'&&signatureValue(fields[d.key])))for(const [key,value] of Object.entries(rosterRegistration(source,formId)))if(next[key]==null||String(next[key]).trim()==='')next[key]=value;
  const prefix=formId==='fsags421'?'f421_':'';
  const changed=new Set();
  if(['fsags421','fsags423'].includes(formId)&&[next[prefix+'arrDelayYes'],next[prefix+'arrDelayNo'],next[prefix+'arrRemarks']].every(blankCell)){
   changed.add(prefix+'sta');
   applyArrivalDelay(new Map(form().fields.map(d=>[d.key,d])),fields,next,changed);
  }
  if(Object.keys(next).length!==Object.keys(fields).length||Object.keys(next).some(k=>next[k]!==fields[k])){fields=next;dirty=true;queueLocalDraft()}
 }

 function fullNameValue(value,accountCode=''){
  const name=typeof value==='string'?value.normalize('NFC').trim().replace(/\s+/g,' ').slice(0,160):'';
  const norm=v=>String(v??'').normalize('NFC').trim().toLocaleUpperCase('vi-VN');
  return name&&/^[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*(?: +[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*)+$/u.test(name)&&norm(name)!==norm(accountCode)?name:''
 }
 function accountNamePlan(code,values,name,source='',roster={},accountCode='',role=''){
  const full=fullNameValue(name,accountCode).toLocaleUpperCase('vi-VN'),out={};
  const signedName={f421_coordArrName:'f421_sigArr',f421_coordDepName:'f421_sigDep',coordArrName:'sigArr',coordDepName:'sigDep',f551_loadingStaffName:'f551_loadingStaffSig',bbbtPerson1:'bbbtSigAgent1'};
  const alias=value=>!!accountCode&&String(value??'').trim().toLocaleUpperCase('vi-VN')===String(accountCode).trim().toLocaleUpperCase('vi-VN');
  const put=(k,v)=>{if(v&&!values[signedName[k]]&&(values[k]==null||typeof values[k]==='string'&&!values[k].trim()||alias(values[k])))out[k]=v};
  if(!full)return out;
  if(code==='fsags421'||code==='fsags423'){const pre=code==='fsags421'?'f421_':'';put(pre+'coordArrName',full);put(pre+'coordDepName',full)}
  else if(code==='fsags551')put('f551_loadingStaffName',full);
  else if(code==='fsags94')put('clc94_checkedBy',full);
  else if(code==='tvj_gof_035')put('Name',full);
  else if(code==='fsags54'){
   const norm=x=>String(x??'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleUpperCase('vi-VN'),names=[norm(full),norm(accountCode)].filter(Boolean),match=x=>names.includes(norm(x));
   const ld=match(roster.ld),ls=match(roster.ls);
   if(ld&&!ls)put('FSAGS54_name1',full);else if(ls&&!ld)put('FSAGS54_name2',full);
   else if(!ld&&!ls&&['CBTT','LD','LOAD PLANNER'].includes(norm(role)))put('FSAGS54_name1',full);
   else if(!ld&&!ls&&['LS','LOADING SUPERVISOR','SUPERVISOR'].includes(norm(role)))put('FSAGS54_name2',full);
  }else if(code==='bbbt'){
   const duty=['fsags421','fsags423'].includes(source)?'Co-ordinator':source==='fsags551'?'Loading Supervisor':'';
   put('bbbtPerson1',full);if(!values.bbbtSigAgent1&&(!values.bbbtPerson1||alias(values.bbbtPerson1)||String(values.bbbtPerson1).trim().toLocaleUpperCase('vi-VN')===full))put('bbbtDuty1',duty)
  }
  return out
 }
 const accountNameKey=uid=>localKey('account-full-name-v551',uid);
 async function rememberedAccountName(c){
  const fresh=standalone?'':fullNameValue(c.accountFullName,c.accountCode);
  const cached=await localRecord(accountNameKey(c.userId));if(ctx()?.userId!==c.userId)throw Error('Tài khoản đã thay đổi.');
  if(fresh){if(cached!==fresh)await localRecord(accountNameKey(c.userId),fresh);if(ctx()?.userId!==c.userId)throw Error('Tài khoản đã thay đổi.');return fresh}
  // A logged-in account with no confirmed full name must not reuse an old alias.
  if(!standalone&&Object.hasOwn(c,'accountFullName')){if(cached!=null)await localRecord(accountNameKey(c.userId),null);return ''}
  const verified=fullNameValue(cached,c.accountCode);if(verified)return verified;
  const p=await localRecord(personalKey(c.userId));if(ctx()?.userId!==c.userId)throw Error('Tài khoản đã thay đổi.');return p?.manual!==true?fullNameValue(p?.fullName,c.accountCode):''
 }
 function bbbtConfirmedName(verified,profiles,accountCode){return fullNameValue(verified,accountCode)||profiles.map(p=>signatureValue(p?.signature)?fullNameValue(p?.fullName,accountCode):'').find(Boolean)||''}
 async function prefillAccountName(source='',existing=false){
  if(!docId||!flightId||completedAt||exportedAt)return false;
  const c=guard(),id=docId,k=formId,d=day,flight=flightId;
  if(await localRecord(handLock(c.userId,d,flight))||await localRecord(localKey('handover-fds-review',c.userId,id)))return false;
  let name=await rememberedAccountName(c);
  if(k==='bbbt'&&!name){const profile=await localRecord(personalKey(c.userId));name=bbbtConfirmedName(name,[profile,c.personalProfile],c.accountCode)}
  if(ctx()?.userId!==c.userId||docId!==id||formId!==k||day!==d||flightId!==flight||!formsActive()||completedAt||exportedAt||handViewing())return false;
  const patch=accountNamePlan(k,fields,name,source,flights.find(x=>x.id===flight)?.roster_names||{},c.accountCode,c.role);
  if(!Object.keys(patch).length)return false;
  Object.assign(fields,patch);
  if(existing){markEdited();await queueLocalDraft()}
  return true
 }
 function seed(){const f=flights.find(x=>x.id===flightId);if(!f)return;const pre=formId==='fsags421'?'f421_':formId==='fsags551'?'f551_':'';const map={date:day,fltBefore:f.arrival,fltAfter:f.departure,regn:f.aircraft_reg,acType:f.aircraft_type};if(f.manual){const hm=n=>Number.isInteger(n)&&n>=0&&n<1440?String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'):'';Object.assign(map,{sta:hm(f.sta_min),std:hm(f.std_min),bayBefore:f.arrival&&f.bay?f.bay:undefined,bayAfter:f.departure&&f.bay?f.bay:undefined})}const next={};for(const [k,v] of Object.entries(map)){if(v!=null)next[pre+k]=String(v)}if(formId==='bbbt')Object.assign(next,{bbbtFlight:[...new Set([f.arrival,f.departure].filter(Boolean))].join('/'),bbbtRegn:f.aircraft_reg||'',bbbtAcType:f.aircraft_type||'',bbbtDateText:day,bbbtRoute:[...new Set([f.arrival_route,f.departure_route].filter(Boolean))].join(' / ')});if(formId==='tvj_gof_035'){const hm=n=>Number.isInteger(n)&&n>=0&&n<1440?String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'):'';Object.assign(next,{date:day,flightNumber:[f.arrival,f.departure].filter(Boolean).join('/'),acRegistration:f.aircraft_reg||'',station:'CXR',routing:[f.arrival_route,f.departure_route].filter(Boolean).join(' / '),parkingPosition:f.bay==null?'':String(f.bay),sta:hm(f.sta_min),std:hm(f.std_min)});const ac=String(f.aircraft_type||'').toUpperCase();if(ac==='A320')next.acTypeA320=true;if(ac==='A321')next.acTypeA321=true;if(['B737-8','B38M','B737 MAX 8'].includes(ac))next.acTypeB7378=true;}if(formId==='fsags94')Object.assign(next,{clc94_flightDate:[f.departure||f.arrival,day].filter(Boolean).join(' / '),clc94_sector:f.departure_route||f.arrival_route||'',clc94_acType:f.aircraft_type||'',clc94_acReg:f.aircraft_reg||''});if(formId==='fsags54')Object.assign(next,{FSAGS54_flightDate:[f.departure||f.arrival,day].filter(Boolean).join(' / '),FSAGS54_sector:f.departure_route||f.arrival_route||'',FSAGS54_acType:f.aircraft_type||'',FSAGS54_acReg:f.aircraft_reg||''});Object.assign(next,routeFields(f,formId),rosterPrefill(f,formId));fields=Object.fromEntries(Object.entries(next).filter(([k])=>form().fields.some(x=>x.key===k)).map(([k,v])=>[k,upperField(form().fields.find(x=>x.key===k),v)]));applyArrivalDelay(new Map(form().fields.map(d=>[d.key,d])),{},fields,new Set(Object.keys(fields)));dirty=true}
 function openLatestOrNew(){
  if(!flightId||!form())return;
  if(docs.length){const d=docs.slice().sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))||b.revision-a.revision)[0];applyDoc(d);}
  else{docId=crypto.randomUUID();rev=0;seed();dirty=false;}
 }
 async function switchFormOrFlight(nextFlight,nextForm,options={}){
  requireForm(nextForm);if(busy||!options.direct&&!discard())return false;
  busy=true;try{rememberEditorView();const source=nextForm==='bbbt'&&nextFlight===flightId&&docId&&formId!=='bbbt'?formId:options.returnTo?.formId||'';msg('Đang mở biểu mẫu…');await flushDraft();flightId=nextFlight;formId=nextForm;resetDoc();await loadDocs();guard();if(await openHandView(guard().userId,day,flightId)){expanded=true;rosterListOpen=false;render();return true}openLatestOrNew();const newId=!docs.length?docId:'';await restoreLocalDraft();fillDraftRoutes();await prefillAccountName(source,!(newId&&docId===newId));await ensureBbbtSerial();if(newId&&docId===newId||flightId&&!rev&&!dirty){queueLocalDraft();await draftWrites}expanded=!!flightId;rosterListOpen=false;await rememberSession();fieldReturn=options.returnTo||null;quickOpen=!!options.quick;lastStatus='';lastBad=false;render();return true;}finally{busy=false;}
 }
 async function toggleBbbt(){if(!flightId||!docId||busy)return;const c=guard(),d=day,id=flightId;if(formId!=='bbbt'){const previous={owner:c.userId,day:d,flightId:id,formId,docId,rev,fields:{...fields},dirty,completedAt,exportedAt,docs:docs.slice(),scroll:document.querySelector('.er389-editor')?.scrollTop||0};if(dirty){queueLocalDraft();await draftWrites;const w=await localRecord(localKey('working',c.userId,d,id,formId));if(w?.document_id!==docId||w?.revision!==rev||JSON.stringify(w.fields)!==JSON.stringify(fields))throw Error('Chưa tự lưu được biểu mẫu; chưa chuyển sang BBBT.')}await switchFormOrFlight(id,'bbbt',{direct:true,quick:true,returnTo:previous});return}const p=fieldReturn;if(!p||p.owner!==c.userId||p.day!==d||p.flightId!==id)return;if(dirty){queueLocalDraft();await draftWrites;const w=await localRecord(localKey('working',c.userId,d,id,formId));if(w?.document_id!==docId||w?.revision!==rev||JSON.stringify(w.fields)!==JSON.stringify(fields))throw Error('Chưa tự lưu được BBBT; chưa quay lại.')}formId=p.formId;docId=p.docId;rev=p.rev;fields={...p.fields};dirty=p.dirty;completedAt=p.completedAt;exportedAt=p.exportedAt;docs=p.docs;fieldReturn=null;expanded=true;quickOpen=false;await rememberSession();render();const editor=document.querySelector('.er389-editor');if(editor)editor.scrollTop=p.scroll}
 async function openDoc(id,revision){const d=docs.find(x=>x.document_id===id&&x.revision===revision);if(busy||!d||!discard())return;busy=true;try{await flushDraft();applyDoc(d);if(formId==='bbbt'&&d.payload?.status!=='COMPLETED'&&d.revision===Math.max(...docs.filter(x=>x.document_id===id).map(x=>x.revision)))await prefillAccountName('',true);await rememberSession();render()}finally{busy=false}}
 async function save(options={}){const c=guard();await assertHandUnlocked(c.userId,day,flightId);activePopup?.capture();if(Object.keys(quickRaw).length)throw Error('Còn PCS/KG nhập dở; đã tự lưu trên máy. Hoàn tất hoặc bỏ phần nhập dở trước khi tạo phiên bản.');if(!flightId||!form())throw Error('Chọn chuyến và biểu mẫu.');if(formId==='bbbt'&&!fields.bbbtSerial)throw Error('Chưa có SERI BBBT. Bấm CẤP SERI BBBT trước khi lưu.');if(!docId)throw Error('Tạo hồ sơ trước khi lưu.');if(!dirty&&rev>0&&!options.complete&&!options.exported)return msg('Không có thay đổi.');const id=docId,d=day,f=flightId,k=formId,r=rev;busy=true;try{msg('Đang lưu biểu mẫu trên máy…');const record={document_id:id,flight_id:f,service_date:d,form_code:k,revision:r+1,payload:{schema:'sags-ereport-draft-v1',status:options.complete||completedAt?'COMPLETED':'DRAFT',completed_at:options.complete?new Date().toISOString():completedAt,exported_at:options.exported?new Date().toISOString():exportedAt,flight:flightSnapshot(),fields:{...fields},...(options.formCheck?{form_check:options.formCheck}:{})},created_by:c.userId,created_at:new Date().toISOString()};await draftWrites;await appendRevision(localKey('docs',c.userId,d,f,k),record,r,localKey('working',c.userId,d,f,k));guard();if(day!==d||flightId!==f||formId!==k||docId!==id)return;rev++;completedAt=record.payload.completed_at;exportedAt=record.payload.exported_at;dirty=false;pendingDraft=null;saveState={key:draftIdentity(),phase:'saved',at:record.created_at};await rememberSession();await loadDocs();lastArchive={uid:c.userId,d,f,k,r:rev};if(!options.deferRender)render();else{updateEditorStatus();showSaveState()}msg(completedAt?'Đã lưu biểu mẫu hoàn tất trên máy · lần '+rev:'Đã lưu bản nháp trên máy · lần '+rev);}finally{busy=false}}
 async function templateSource(path){const url=new URL(path,document.baseURI).href;if(standalone||!root.caches||url.startsWith('data:'))return {url};try{const cache=await caches.open('sags-manager-ereport-offline-v5999');const response=await cache.match(url);if(response){const local=URL.createObjectURL(await response.blob());return {url:local,release:()=>URL.revokeObjectURL(local)}}}catch{}return {url}}
 function setTemplateImage(img,path){return templateSource(path).then(source=>new Promise((resolve,reject)=>{img.addEventListener('load',()=>{source.release?.();resolve(img)},{once:true});img.addEventListener('error',()=>{source.release?.();reject(Error('Không đọc được ảnh biểu mẫu.'))},{once:true});img.src=source.url}))}
 function signatureValue(v){return typeof v==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<400000}
 const BBBT_PHOTOS=["bbbtPhoto1","bbbtPhoto2","bbbtPhoto3","bbbtPhoto4","bbbtPhoto5","bbbtPhoto6","bbbtPhoto7","bbbtPhoto8","bbbtPhoto9","bbbtPhoto10","bbbtPhoto11","bbbtPhoto12"];
 function photoValue(v){return typeof v==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<400000}
 function visiblePages(f,values){return f.pages.filter(p=>!p.optional||f.fields.some(d=>d.pageId===p.id&&photoValue(values[d.key])))}
 function pageFields(f,p,values){const defs=f.fields.filter(d=>d.pageId===p.id).map(d=>d.key==='bbbtSerial'?{...d,y:d.y-.005,h:d.h+.010}:d);if(!p.optional)return defs;const photos=defs.filter(d=>photoValue(values[d.key])),m=photos.length,[cols,rows]=m<=1?[1,1]:m===2?[1,2]:m<=4?[2,2]:m<=6?[2,3]:m<=8?[2,4]:m<=9?[3,3]:[3,4],X=.0806,Y=p===ULD_PHOTO_PAGE ? .06 : .1567,W=.8384,H=p===ULD_PHOTO_PAGE ? .88 : .788,G=.016,w=(W-G*(cols-1))/cols,h=(H-G*(rows-1))/rows;return photos.map((d,i)=>({...d,x:X+(i%cols)*(w+G),y:Y+Math.floor(i/cols)*(h+G),w,h}))}

 // Bulk actions only on blank fields; checklist-positive entries must be explicitly whitelisted.
 const BULK_CHECK_KEYS=new Set(['cargoArr','cargoDep','seqArr','seqDep','postDeparture','f421_postDeparture','f551_fodArr','f551_fodDep','f551_walk','f551_safetyArr','f551_safetyDep','f551_comptCheck','f551_sequenceArr','f551_sequenceDep','f551_uldArr','f551_uldDep','f551_aCabinDoors','f551_aPanels','f551_aFuselage','f551_bDoorSeal','f551_bFloor','f551_bBallMats','f551_bNets','f551_lirLatest','f551_notocCrew','f551_restraints','f551_postDep','fodInspectionChecked','fwdCompartmentChecked','fwdDividerNet','fwdAllRestraints','fwdPlacard','aftCompartmentChecked','aftDividerNet','aftAllRestraints','aftPlacard','loadingWithinLimit']);
 const blankCell=v=>v===undefined||v===null||v==='';
 function markableField(d){return !!d&&['checkbox','text','textarea','number','time'].includes(d.type)&&!/(?:signature|sig(?:arr|dep|[12])$|name|fullname|staff_?id|person\d|duty\d|serial|flight|fltBefore|fltAfter|regn|registration|acType|acReg|date|sector|route|bay|station|parkingPosition|turnaround|nightStop|arrivalOnly|departureOnly)/i.test(d.key+' '+d.label)&&!/(?:^|_)departure$/i.test(d.key)}
 function markValue(action,d){return action==='tick'?true:action==='na'?'N/A':action==='nil'?(d?.type==='checkbox'?false:'NIL'):action==='slash'?'/':undefined}
 function bulkPlan(defs,values,action,pending={}){
  if(!['tick','na','nil'].includes(action))return [];
  const entries=[];
  for(const d of defs){
   if(pending[d.key]||!blankCell(values[d.key]))continue;
   if(d.type==='checkbox'){
    if(d.key==='damageFound'&&d.bind==='vz_damageFound'){
     // TVJ last row is an acknowledgment of the reporting requirement. Only
     // auto-mark with explicit NIL time (or fill blank time with NIL).
     const t=values.damageFoundTime,r=values.irregularityReport;
     if((String(t||'').toUpperCase()==='NIL'||(blankCell(t)&&['tick','nil'].includes(action)))&&(blankCell(r)||r==='NIL')&&!pending.damageFoundTime&&!pending.irregularityReport){entries.push([d.key,true]);if(action==='tick'&&blankCell(t))entries.push(['damageFoundTime','NIL']);}
    }else if(BULK_CHECK_KEYS.has(d.key)||/^(?:FSAGS54_check_|clc94_check_)\d+$/.test(d.key))entries.push([d.key,true]);
   }else if(action!=='tick'&&markableField(d)){
    entries.push([d.key,markValue(action,d)]);
   }
  }
  return entries;
 }
 function checkText(v){return v===true||v==='OK'?'✓':v===false||v==='NIL'?'NIL':v==='NA'?'N/A':v==='N/A'||v==='/'||v==='X'?v:''}
 function personalNameField(d){return d.type==='text'&&(/(?:full\s*name|load planner name|supervisor name|checked by name|loading staff name)/i.test(d.label)||['Name','clc94_checkedBy','clc94_checkedByName'].includes(d.key))}
 function cleanPersonal(p){return {fullName:fullNameValue(p?.fullName),signature:signatureValue(p?.signature)?p.signature:''}}
 const personalKey=uid=>localKey('personal-profile',uid);
 async function ownPersonal(c=guard()){const saved=cleanPersonal(await localRecord(personalKey(c.userId)));if(ctx()?.userId!==c.userId)throw Error('Tài khoản đã thay đổi.');return saved}
 async function cachePersonal(c){if(standalone)return ownPersonal(c);const raw=await localRecord(personalKey(c.userId)),stored=cleanPersonal(raw),account=cleanPersonal(c.personalProfile);const full=await rememberedAccountName(c);const next=raw?.manual===true?{fullName:stored.fullName||full,signature:stored.signature||account.signature,manual:true}:{fullName:full||account.fullName,signature:stored.signature||account.signature};if(ctx()?.userId!==c.userId)throw Error('Tài khoản đã thay đổi.');await localRecord(personalKey(c.userId),next);return next}
async function signatureImageToDataURL(file){const url=URL.createObjectURL(file);try{const img=new Image;await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error("Không đọc được ảnh chữ ký"));img.src=url});const maxSide=1600;const scale=Math.min(1,maxSide/Math.max(img.naturalWidth,img.naturalHeight));const sw=Math.max(1,Math.round(img.naturalWidth*scale));const sh=Math.max(1,Math.round(img.naturalHeight*scale));const src=document.createElement("canvas");src.width=sw;src.height=sh;const sctx=src.getContext("2d",{willReadFrequently:true});sctx.clearRect(0,0,sw,sh);sctx.drawImage(img,0,0,sw,sh);const image=sctx.getImageData(0,0,sw,sh);const d=image.data;let minX=sw,minY=sh,maxX=-1,maxY=-1;for(let y=0;y<sh;y++){for(let x=0;x<sw;x++){const i=(y*sw+x)*4;const r=d[i],g=d[i+1],b=d[i+2],a=d[i+3];if(a<12)continue;const max=Math.max(r,g,b);const min=Math.min(r,g,b);const nearWhite=r>226&&g>226&&b>226&&max-min<28;if(nearWhite){d[i+3]=0;continue}if(d[i+3]>18){if(x<minX)minX=x;if(y<minY)minY=y;if(x>maxX)maxX=x;if(y>maxY)maxY=y}}}sctx.putImageData(image,0,0);if(maxX<minX||maxY<minY){throw new Error("Không nhận được nét chữ ký rõ.")}const pad=Math.max(6,Math.round(Math.min(sw,sh)*.015));minX=Math.max(0,minX-pad);minY=Math.max(0,minY-pad);maxX=Math.min(sw-1,maxX+pad);maxY=Math.min(sh-1,maxY+pad);const cropW=maxX-minX+1;const cropH=maxY-minY+1;const out=document.createElement("canvas");out.width=960;out.height=252;const octx=out.getContext("2d");octx.imageSmoothingEnabled=true;octx.imageSmoothingQuality="high";octx.clearRect(0,0,out.width,out.height);const safe=4;const fit=Math.min((out.width-safe*2)/cropW,(out.height-safe*2)/cropH);const dw=Math.max(1,Math.round(cropW*fit));const dh=Math.max(1,Math.round(cropH*fit));const dx=Math.round((out.width-dw)/2);const dy=Math.round((out.height-dh)/2);octx.drawImage(src,minX,minY,cropW,cropH,dx,dy,dw,dh);return out.toDataURL("image/png")}finally{URL.revokeObjectURL(url)}}
 async function openPersonal(){const c=guard(),p=await (standalone?ownPersonal(c):cachePersonal(c));const dlg=el('dialog',null,'er371-dialog er516-profile');document.body.append(dlg);dlg.append(el('h3','Lấy mẫu chữ kí'),el('p','Lưu mẫu chữ ký theo tài khoản, dùng cả offline. Chỉ ký khi xác nhận.'));const name=field(dlg,'Full name',input('text',p.fullName));name.maxLength=160;bindUppercase(name);let sig=p.signature;const savedStatus=el('p',p.fullName&&p.signature?'Đã lưu mẫu trên thiết bị.':'Nhập họ tên và ký hoặc chọn ảnh để tự lưu.','er518-sign-status');savedStatus.setAttribute('role','status');dlg.append(savedStatus);let personalWrites=Promise.resolve(),lastSaved=JSON.stringify(cleanPersonal(p));const persist=()=>{const next=cleanPersonal({fullName:name.value,signature:sig});if(!next.fullName||!next.signature){savedStatus.textContent='Cần họ tên đầy đủ (không dùng mã tài khoản) và chữ ký để lưu mẫu.';return Promise.resolve(false)}const snapshot=JSON.stringify(next);personalWrites=personalWrites.catch(()=>{}).then(async()=>{if(ctx()?.userId!==c.userId)throw Error('Tài khoản đã thay đổi.');if(snapshot!==lastSaved){await localRecord(personalKey(c.userId),{...next,manual:true});lastSaved=snapshot}savedStatus.textContent='✓ Đã tự lưu mẫu chữ ký trên thiết bị.';return true});return personalWrites};const autoSave=()=>{void persist().catch(e=>{savedStatus.textContent='Chưa lưu được mẫu: '+e.message})};name.addEventListener('change',autoSave);const preview=el('img');preview.alt='Chữ ký cá nhân';preview.style.cssText='max-width:100%;max-height:120px;object-fit:contain;border:1px solid #c2d2df';dlg.append(preview);const draw=()=>{preview.hidden=!sig;if(sig)preview.src=sig;else preview.removeAttribute('src')};draw();const canvas=el('canvas');canvas.width=640;canvas.height=220;canvas.style.cssText='width:100%;border:1px solid #789;background:#fff;touch-action:none';dlg.append(el('p','Ký mẫu mới hoặc chọn ảnh chữ ký của chính mình (tự lọc nền trắng theo bản cũ).'),canvas);const pen=canvas.getContext('2d');pen.strokeStyle='#003b8e';pen.lineWidth=3;pen.lineCap='round';let drawing=false,ink=false;const pos=e=>{const r=canvas.getBoundingClientRect();return[(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height]};canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drawing=true;pen.beginPath();pen.moveTo(...pos(e))};canvas.onpointermove=e=>{if(drawing){pen.lineTo(...pos(e));pen.stroke();ink=true}};canvas.onpointerup=()=>{if(drawing){drawing=false;if(ink){sig=canvas.toDataURL('image/png');draw();autoSave()}}};canvas.onpointercancel=()=>{drawing=false};const file=input('file','');file.accept='image/png,image/webp,image/jpeg';field(dlg,'Chọn ảnh chữ ký',file);file.onchange=async()=>{try{const f=file.files[0];if(!f)return;if(f.size>5*1024*1024)throw Error('Ảnh chữ ký tối đa 5 MB.');const url=await signatureImageToDataURL(f);if(!signatureValue(url))throw Error('Ảnh PNG không hợp lệ');const im=new Image();im.src=url;await im.decode();if(!dlg.isConnected||ctx()?.userId!==c.userId)return;sig=url;draw();autoSave()}catch(e){msg(e.message,true);alert(e.message)}};const actions=row(dlg);button('VẼ LẠI',()=>{sig='';ink=false;pen.clearRect(0,0,640,220);draw();savedStatus.textContent='Mẫu đã lưu vẫn được giữ đến khi có mẫu mới hợp lệ.'},actions);const finish=async()=>{if(name.value.trim()&&sig)await persist();else await personalWrites;dlg.close()};button('Lưu chữ kí',async()=>{if(await persist()){dlg.close();msg('Đã lưu hồ sơ cá nhân trên máy; sử dụng được offline.')}},actions);button('Đóng',finish,actions);dlg.addEventListener('cancel',e=>{e.preventDefault();void finish().catch(err=>{savedStatus.textContent=err.message})});dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal()}


 // V1.67 source quick-entry.v1.js: original group registry, arithmetic and navigation,
 // bound to Manager's per-document fields and transactional IndexedDB save.
 function legacyNumericWizard(def){
 if(!['fsags421','fsags423','fsags551'].includes(formId)||document.getElementById('sagsQuickEntry'))return false;
   const EQUIPMENT = [
    ['operatorBefore','Operator · Trước'],['operatorAfter','Operator · Sau'],
    ['porterBefore','Porter · Trước'],['porterAfter','Porter · Sau'],
    ['passengerStepBefore','Passenger step · Trước'],['passengerStepAfter','Passenger step · Sau'],
    ['conveyorBefore','Conveyor belt · Trước'],['conveyorAfter','Conveyor belt · Sau'],
    ['tractorBefore','Tractor · Trước'],['tractorAfter','Tractor · Sau']
  ];
  // FSAGS 55.1 uses text keys for the equipment counts. Route its complete
  // visual block through the same wizard as FSAGS 42.3 without renaming fields.
  const EQUIPMENT_551 = [
    ['f551_driver1','Driver · 1'],['f551_driver2','Driver · 2'],
    ['f551_porter1','Porter · 1'],['f551_porter2','Porter · 2'],
    ['f551_step1','Passenger step · 1'],['f551_step2','Passenger step · 2'],
    ['f551_belt1','Conveyor belt · 1'],['f551_belt2','Conveyor belt · 2'],
    ['f551_tractor1','Tractor · 1'],['f551_tractor2','Tractor · 2'],
    ['f551_loader1','Loader · 1'],['f551_loader2','Loader · 2']
  ];
  // FSAGS 42.1 has a different form layout (no Operator/Porter row).
  // Each visual block navigates only within its own related fields.
  // Do not include signatures, computed cells, time cells or long remarks.
  const FS421_QUICK_GROUPS = [
    {heading:'Thông tin chuyến bay · FSAGS 42.1',items:[
      ['f421_fltBefore','Chuyến đến'],['f421_fltAfter','Chuyến đi'],
      ['f421_acType','Loại tàu bay'],['f421_regn','Số đăng ký tàu bay'],
      ['f421_bayBefore','Vị trí đỗ · Đến'],['f421_bayAfter','Vị trí đỗ · Đi'],
      ['f421_route1','Hành trình · Trước CXR'],['f421_route3','Hành trình · Sau CXR']
    ]},
    {heading:'Booking · FSAGS 42.1',items:[
      ['f421_bookingF','Booking · F'],['f421_bookingC','Booking · C'],['f421_bookingY','Booking · Y']
    ]},
    {heading:'Special Info · Đến · FSAGS 42.1',items:[
      ['f421_topWCHR','WCHR'],['f421_topUM','UM'],['f421_topINAD','INAD'],
      ['f421_topSTCH','STCH'],['f421_topVIP','VIP']
    ]},
    {heading:'Special Info · Đi · FSAGS 42.1',items:[
      ['f421_bottomWCHR','WCHR'],['f421_bottomUM','UM'],
      ['f421_bottomINAD','INAD'],['f421_bottomSTCH','STCH'],['f421_bottomVIP','VIP']
    ]},
    {heading:'Delay · FSAGS 42.1',items:[
      ['f421_depDelayMins','Số phút chậm'],['f421_depDelayReason','Nguyên nhân chậm']
    ]},
    {heading:'Offload · FSAGS 42.1',items:Array.from({length:6},(_,i)=>{
      const n=i+1;
      return [
        ['f421_offPcs'+n,'Lần '+n+' · Số kiện'],
        ['f421_offDest'+n,'Lần '+n+' · Điểm đến'],
        ['f421_offTag'+n,'Lần '+n+' · Số thẻ'],
        ['f421_offUld'+n,'Lần '+n+' · ULD / Vị trí'],
        ['f421_offReloadPos'+n,'Lần '+n+' · Vị trí reload']
      ];
    }).flat()}
  ];
  function configuredGroup(key){
    if(EQUIPMENT_551.some(([k])=>k===key)){
      return {heading:'Ramp Manpower & Equipment · FSAGS 55.1',
        steps:EQUIPMENT_551.map(([k,label])=>({key:k,label,kind:'text'}))};
    }
    const section=FS421_QUICK_GROUPS.find(g=>g.items.some(([k])=>k===key));
    if(!section)return null;
    return {heading:section.heading,steps:section.items.map(([k,label])=>({
      key:k,label,kind:field(k)?.type==='number'?'number':'text'
    }))};
  }
  const BAG_PAX_PARTS = ['ADL','CHD','INF'];
  
  const numberText = x => String(x??'').trim();
  function field(key) { return form()?.fields.find(f=>f.key===key && (f.type==='number'||f.type==='text')); }
  function groupFor(key) {
    const custom=configuredGroup(key);if(custom)return custom;
    // V6.4.41: NEXT/PREV must stay inside the visual function rectangle that
    // the operator tapped. Never walk horizontally into the neighbouring block.
    const equipment=/^(operator|porter|passengerStep|conveyor|tractor)(Before|After)$/.exec(key);
    if(equipment){
      const steps=EQUIPMENT.map(([k,label])=>({key:k,label,kind:'equipment'}));
      return {heading:'Ramp Manpower & Equipment · FSAGS 42.3',steps};
    }
    const pax=/^(f421_)?(arr|dep)Pax(TTL|C|Y|I)$/.exec(key);
    if(pax){
      const prefix=pax[1]||'',row=pax[2],label={arr:'ARR PAX',dep:'DEP PAX'}[row];
      const steps=['TTL','C','Y','I'].map(part=>({key:`${prefix}${row}Pax${part}`,label:`${label} · ${part}`,kind:'pax'}));
      return {heading:`Hành khách · ${label} · FSAGS ${prefix?'42.1':'42.3'}`,steps};
    }
    const m=/^(f421_)?b([123])(ADL|CHD|INF|TotalBags)$/.exec(key);
    if(!m)return null;
    const prefix=m[1]||'',n=m[2],part=m[3];
    const ordinal={1:'1ST',2:'2ND',3:'3RD'}[n]||(`Lần ${n}`);
    // Passenger count block is vertical: ADL -> CHD -> INF. TOTAL is computed
    // by updateBagTotals() and is intentionally never an input step.
    const steps=BAG_PAX_PARTS.map(p=>({key:`${prefix}b${n}${p}`,label:`${ordinal} · ${p}`,kind:'number'}));
    const k=`${prefix}b${n}TotalBags`;
    steps.push({key:k,label:`${ordinal} · Total Bags · Số kiện`,kind:'bag',part:'pcs'},{key:k,label:`${ordinal} · Total Bags · Số kg`,kind:'bag',part:'kg'});
    return {heading:`Số khách · ${ordinal} · FSAGS ${prefix?'42.1':'42.3'}`,steps};
  }
  function parseBag(value) {
    const old=numberText(value);
    if(/^(N\/A|NIL|\/)$/i.test(old)){const mark=old.toUpperCase();return {pcs:mark,kg:mark,original:mark,valid:true,dirty:false}};
    if(!old)return {pcs:'',kg:'',original:old,valid:true,dirty:false};
    const match=/^(\d+)\s*(?:pcs|kiện)?\s*\/\s*(\d+)\s*(?:kgs?|kg)?$/i.exec(old);
    return match ? {pcs:match[1],kg:match[2],original:old,valid:true,dirty:false}
      : {pcs:'',kg:'',original:old,valid:false,dirty:false};
  }
  // Integer-only arithmetic for baggage, pax and equipment counts. Never evaluate code.
  function quickCalculate(left,op,right){
    if(!/^\d+$/.test(String(left).trim())||!/^\d+$/.test(String(right).trim()))return null;
    const a=Number(left),b=Number(right);
    if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b))return null;
    const n=op==='+'?a+b:op==='-'?a-b:op==='×'?a*b:op==='÷'&&b!==0?a/b:NaN;
    return Number.isSafeInteger(n)&&n>=0?String(n):null;
  }
  function quickSlashAllowed(st,next){return !!(st?.kind==='bag'&&st.part==='pcs'&&next?.key===st.key&&next.part==='kg')}

 const group=groupFor(def.key);if(!group)return false;const steps=group.steps.filter(s=>!!field(s.key));let index=steps.findIndex(s=>s.key===def.key);if(index<0)return false;
 const identity=docId,uid=owner,valid=()=>docId===identity&&ctx()?.userId===uid&&formsActive();
 const dialog=el('dialog');dialog.id='sagsQuickEntry';dialog.className='open';dialog.setAttribute('aria-label','Nhập nhanh FSAGS');dialog.innerHTML="<div class=\"sq-card\"><div class=\"sq-overline\" id=\"sqHeading\"></div><div class=\"sq-title\" id=\"sqTitle\" aria-live=\"polite\"></div><div class=\"sq-count\" id=\"sqCount\"></div><input id=\"sqValue\" class=\"sq-input\" type=\"text\" inputmode=\"numeric\" enterkeyhint=\"next\" autocomplete=\"off\" spellcheck=\"false\" aria-labelledby=\"sqTitle\"><div class=\"sq-hint\" id=\"sqHint\"></div><button id=\"sqRestoreDraft\" type=\"button\" hidden style=\"width:100%;min-height:36px;margin:6px 0;border:1px solid #60a5fa;background:#eff6ff;color:#1d4ed8\">↩ Khôi phục số nhập dở trên máy</button><button id=\"sqDiscardDraft\" type=\"button\" hidden style=\"width:100%;min-height:32px;margin:4px 0;border:1px solid #d1d5db;background:#fff;color:#475569\">Bỏ số nhập dở</button><div class=\"sq-error\" id=\"sqError\" role=\"alert\"></div><div class=\"sq-actions\" id=\"sqExtras\"><button id=\"sqCalc\" type=\"button\">Máy tính</button></div><div id=\"sqCalcPanel\" hidden><div class=\"sq-actions\"><input id=\"sqCalcLeft\" class=\"sq-input\" inputmode=\"numeric\" aria-label=\"Số thứ nhất\"><input id=\"sqCalcRight\" class=\"sq-input\" inputmode=\"numeric\" aria-label=\"Số thứ hai\"></div><div class=\"sq-actions\"><button type=\"button\" data-sq-op=\"+\">+</button><button type=\"button\" data-sq-op=\"-\">−</button><button type=\"button\" data-sq-op=\"×\">×</button><button type=\"button\" data-sq-op=\"÷\">÷</button></div></div><div class=\"sq-actions\"><button id=\"sqPrev\" type=\"button\">‹ Trước</button><button id=\"sqNext\" class=\"sq-next\" type=\"button\">Tiếp ›</button></div><button id=\"sqClose\" class=\"sq-close\" type=\"button\">Đóng nhập nhanh</button></div>";document.body.append(dialog);
 const q=id=>dialog.querySelector('#'+id),val=q('sqValue'),err=q('sqError'),bags=new Map();q('sqClose').before(el('small',null,'er500-popup-status'));showSaveState();let saving=false;
 q('sqRestoreDraft').hidden=true;q('sqDiscardDraft').hidden=true;
 function bag(k){if(!bags.has(k)){const b=parseBag(fields[k]);if(quickRaw[k])Object.assign(b,quickRaw[k],{dirty:true});bags.set(k,b)}return bags.get(k)}
 function paint(){if(!valid())return;const st=steps[index];q('sqHeading').textContent=group.heading;q('sqTitle').textContent=st.label;q('sqCount').textContent='Trường '+(index+1)+'/'+steps.length;val.inputMode=st.kind==='text'?'text':'numeric';val.value=st.kind==='bag'?bag(st.key)[st.part]:numberText(fields[st.key]);q('sqDiscardDraft').hidden=!(st.kind==='bag'&&quickRaw[st.key]);q('sqHint').textContent=st.kind==='bag'?(quickRaw[st.key]?'Đã khôi phục PCS/KG nhập dở trên máy. ':'')+'Total Bags giữ nguyên 1 ô: số kiện/số kg.':'Bấm Tiếp để lưu và chuyển sang trường kế tiếp trong cùng nhóm.';err.textContent='';q('sqCalc').hidden=st.kind==='text';q('sqCalcPanel').hidden=true;q('sqPrev').disabled=index===0;q('sqNext').textContent=index===steps.length-1?'Lưu & Đóng':'Tiếp ›';val.focus({preventScroll:true});val.select()}
 function setField(k,v){if(!valid())throw Error('Chuyến đang mở đã thay đổi.');applyFormPatch({[k]:v})}
 function capture(leaving=false){if(!valid())return false;const st=steps[index],raw=val.value.trim();if(st.kind==='bag'){const b=bag(st.key);if(/^(N\/A|NIL|\/)$/i.test(raw)){b.pcs=b.kg=raw.toUpperCase();b.dirty=false;delete quickRaw[st.key];setField(st.key,raw.toUpperCase());queueLocalDraft();return true}if(raw&&!/^\d+$/.test(raw)){err.textContent='Chỉ nhập số nguyên không âm.';return false}if(b[st.part]!==raw){b[st.part]=raw;b.dirty=true;quickRaw[st.key]={pcs:b.pcs,kg:b.kg};markEdited();queueLocalDraft()}if(b.dirty&&st.part==='kg'&&leaving){if((!!b.pcs)!==(!!b.kg)||b.pcs&&!/^\d+$/.test(b.pcs)||b.kg&&!/^\d+$/.test(b.kg)){err.textContent='Total Bags cần đủ số kiện và số kg.';return false}delete quickRaw[st.key];setField(st.key,b.pcs?b.pcs+'/'+b.kg:'');b.dirty=false;queueLocalDraft()}return true}
 if(st.kind!=='text'&&raw&&!/^\d+$/.test(raw)&&!/^(N\/A|NIL|\/)$/i.test(raw)){err.textContent='Chỉ nhập số nguyên không âm, N/A, NIL hoặc /.';return false}setField(st.key,raw);return true}
 async function finish(){if([...bags.values()].some(b=>b.dirty)&&!confirm('Total Bags còn nhập dở. Phần nhập dở đã lưu riêng trên máy, biểu mẫu giữ nguyên giá trị hoàn chỉnh cũ. Đóng nhập nhanh?'))return;await flushDraft();activePopup=null;dialog.close();dialog.remove();updateEditorStatus()}
 async function move(dir,close=false){if(saving)return;saving=true;try{if(!capture(close||dir>0))return;if(close||index+dir>=steps.length){await finish();return}index=Math.max(0,index+dir);paint()}catch(e){err.textContent=e.message}finally{saving=false}}
 activePopup={capture:()=>capture(false)};bindUppercase(val);val.addEventListener('input',()=>{err.textContent='';capture(false)});q('sqPrev').onclick=()=>void move(-1);q('sqNext').onclick=()=>void move(1);q('sqClose').onclick=()=>void move(0,true);q('sqDiscardDraft').onclick=()=>{const st=steps[index];if(st.kind!=='bag'||!confirm('Bỏ phần PCS/KG đang nhập dở, giữ số liệu cũ?'))return;delete quickRaw[st.key];bags.delete(st.key);queueLocalDraft(true);paint()};q('sqCalc').onclick=()=>{q('sqCalcPanel').hidden=!q('sqCalcPanel').hidden;if(!q('sqCalcPanel').hidden){q('sqCalcLeft').value=/^\d+$/.test(val.value)?val.value:'';q('sqCalcRight').value='';q('sqCalcRight').focus()}};
 q('sqCalcPanel').onclick=e=>{const op=e.target.closest('[data-sq-op]')?.dataset.sqOp;if(!op)return;const r=quickCalculate(q('sqCalcLeft').value,op,q('sqCalcRight').value);if(r===null){err.textContent='Kết quả phải là số nguyên không âm; kiểm tra phép tính.';return}val.value=r;capture(false);q('sqCalcPanel').hidden=true;val.focus()};
 val.onkeydown=e=>{if(e.isComposing)return;if(e.key==='Tab'||e.key==='Enter'||e.key==='/'&&quickSlashAllowed(steps[index],steps[index+1])){e.preventDefault();void move(e.key==='Tab'&&e.shiftKey?-1:1)}else if(e.key==='ArrowRight'&&steps[index].kind!=='text'){e.preventDefault();void move(1)}else if(e.key==='ArrowLeft'&&steps[index].kind!=='text'){e.preventDefault();void move(-1)}};dialog.addEventListener('cancel',e=>{e.preventDefault();void move(0,true)});dialog.showModal();paint();return true
 }
 // V1.67 checklist panel: same header, original 54 tri-state vs 94 tick-only, explicit blank marks.
 function legacyChecklist(){
 const f=form();if(!['fsags54','fsags94'].includes(f.id))return false;const id=docId,uid=owner,tri=f.id==='fsags54',dialog=el('dialog');dialog.id='sags5494Quick';dialog.className='open';dialog.setAttribute('aria-label','Nhập nhanh checklist');dialog.innerHTML="<div class=\"q-card\"><div class=\"q-head\"><div class=\"q-title\" id=\"sags5494QuickTitle\"></div><div class=\"q-sub\" id=\"sags5494QuickSub\"></div></div><div class=\"q-body\" id=\"sags5494QuickBody\"></div><div class=\"q-actions\"><button class=\"q-close\" id=\"sags5494QuickClose\">ĐÓNG</button><button class=\"q-primary\" id=\"sags5494QuickSave\">CẬP NHẬT BIỂU MẪU</button></div></div>";document.body.append(dialog);const q=x=>dialog.querySelector('#'+x),body=q('sags5494QuickBody');q('sags5494QuickTitle').textContent='NHẬP NHANH · '+(tri?'F/SAGS-CXR/54':'F/SAGS-CXR/94');q('sags5494QuickSub').textContent=tri?'LOAD CONTROL CHECKLIST':'AIRLINES CLC/CAPTAIN PRODUCE LOADSHEET CHECKLIST';
 const grid=el('div',null,'q-grid');body.append(grid);const changes=new Map();for(const d of f.fields.filter(x=>x.type==='text'||x.type==='textarea')){const n=d.type==='textarea'?el('textarea'):input('text','');n.value=formDateDisplay(d,fields[d.key])??'';bindUppercase(n,d);const lab=el('label',d.label);lab.append(n);grid.append(lab);if(d.type==='textarea')lab.style.gridColumn='1/-1';n.oninput=()=>changes.set(d.key,n.value)}
 f.fields.filter(d=>d.type==='checkbox').forEach((d,i)=>{const r=el('div',null,'q-row');r.append(el('div',String(i+1).padStart(2,'0')+'. '+d.label,'q-label'));const value=fields[d.key]===true||fields[d.key]==='OK'?'1':fields[d.key]===false?'NIL':fields[d.key]==='NA'?'N/A':String(fields[d.key]??'');const opts=[['','—'],['1',tri?'√':'✓'],...(tri?[['X','X']]:[]),['N/A','N/A'],['/','╱'],['NIL','NIL']];if(value&&!opts.some(x=>x[0]===value))opts.push([value,value]);const n=select(opts,value);n.setAttribute('aria-label',d.label);n.onchange=()=>changes.set(d.key,n.value==='1'?true:n.value);r.append(n);body.append(r)});
 const close=()=>{quickOpen=false;dialog.close();dialog.remove()};q('sags5494QuickClose').onclick=()=>{if(!changes.size||confirm('Đóng mà chưa cập nhật các thay đổi?'))close()};q('sags5494QuickSave').onclick=async()=>{try{if(docId!==id||ctx()?.userId!==uid)throw Error('Hồ sơ đã thay đổi.');if(changes.size){applyFormPatch(Object.fromEntries(changes),true);await flushDraft()}close();render();msg('Đã cập nhật '+f.code)}catch(e){msg(e.message,true)}};dialog.addEventListener('cancel',e=>{e.preventDefault();q('sags5494QuickClose').click()});quickOpen=true;dialog.showModal();return true
 }
 // Source V1.67 applySavedSignatureTemplate mapping (current document only; preserve unrelated signers).
 function legacySignaturePlan(formCode,v,p,side){const out={};const set=(a,b)=>{if(p.signature&&p.fullName){out[a]=p.signature;out[b]=p.fullName.toLocaleUpperCase('vi-VN')}};if(['fsags421','fsags423'].includes(formCode)){const pre=formCode==='fsags421'?'f421_':'';if(!['ARR','DEP','BOTH'].includes(side))throw Error('Chọn ký ARR, DEP hoặc cả hai.');if(side==='ARR'||side==='BOTH')set(pre+'sigArr',pre+'coordArrName');if(side==='DEP'||side==='BOTH')set(pre+'sigDep',pre+'coordDepName')}else if(formCode==='fsags551')set('f551_loadingStaffSig','f551_loadingStaffName');else if(formCode==='bbbt')set('bbbtSigAgent1','bbbtPerson1');return out}
 async function legacyTemplateMenu(){const c=guard(),p=await(standalone?ownPersonal(c):cachePersonal(c));const id=docId,code=formId,dlg=el('dialog',null,'er371-dialog er516-template-menu');document.body.append(dlg);dlg.append(el('h3','Chữ Kí'),el('div',p.fullName&&p.signature?'Đã lưu mẫu: '+p.fullName:'Chưa có mẫu chữ kí.','templateStatus'));const actions=el('div',null,'templateActions');dlg.append(actions);const close=()=>dlg.close();button(p.fullName&&p.signature?'Đổi mẫu':'Lấy mẫu',async()=>{close();await openPersonal()},actions);const chooseSide=['fsags421','fsags423'].includes(code);const sign=async(side)=>{if(guard().userId!==c.userId||docId!==id||formId!==code)throw Error('Hồ sơ đã thay đổi.');const own=await ownPersonal(c);if(!own.fullName||!own.signature)throw Error('Chưa có mẫu chữ kí. Hãy bấm Lấy mẫu trước.');if(guard().userId!==c.userId||docId!==id||formId!==code)throw Error('Hồ sơ đã thay đổi.');const plan=legacySignaturePlan(code,fields,own,side);const entries=Object.entries(plan).filter(([k])=>form().fields.some(d=>d.key===k));if(!entries.length)throw Error('Mẫu này không có quy tắc kí tên tự động từ V1.67; sử dụng ô ký riêng.');const changed=entries.filter(([k,v])=>fields[k]!==v);if(!changed.length){close();return}const sideLabel=side==='BOTH'?'ARR + DEP':side||'';if(changed.some(([k])=>!blankCell(fields[k]))&&!confirm('Thay họ tên/chữ ký đã có tại '+(sideLabel||form().code)+' bằng mẫu của '+own.fullName+'?'))return;if(guard().userId!==c.userId||docId!==id||formId!==code)throw Error('Hồ sơ đã thay đổi.');applyFormPatch(Object.fromEntries(changed),true);await flushDraft();close();if(!$('v300Page')?.querySelector('.er371-paper')||quickOpen)render();else updateEditorStatus();msg('Đã ký '+(sideLabel||form().code)+' và lưu trên máy.')};if(chooseSide){const signGroup=el('div',null,'er521-sign-sides');signGroup.setAttribute('role','group');signGroup.setAttribute('aria-label','Chọn phần cần ký');dlg.insertBefore(signGroup,actions);signGroup.append(el('p','Chọn phần cần ký'));for(const [side,label] of [['ARR','KÝ ARR'],['DEP','KÝ DEP'],['BOTH','KÝ CẢ 2']]){const b=button(label,()=>sign(side),signGroup);b.disabled=!p.fullName||!p.signature}}else button('Kí tên',()=>sign(),actions);button('Đóng',close,actions);button('Xóa sạch mẫu chữ ký đã lưu',async()=>{if(!confirm('Chỉ xóa mẫu cá nhân trên Manager của tài khoản này; không xóa chữ ký trong hồ sơ đã lưu?'))return;if(guard().userId!==c.userId)throw Error('Tài khoản đã thay đổi.');await localRecord(personalKey(c.userId),{fullName:'',signature:'',manual:true});close();msg('Đã xóa mẫu cá nhân trên thiết bị.')},dlg);dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal()}

 function desktopPaperMode(){return !!root.matchMedia?.('(min-width:1024px) and (hover:hover) and (pointer:fine)').matches}
 function bindPaperZoom(zoom,view){let frame=0;const paint=()=>{frame=0;if(view.dataset.zoom===zoom.value)return;view.style.setProperty('--er386-zoom',Number(zoom.value)/100);view.dataset.zoom=zoom.value};zoom.oninput=()=>{if(!desktopPaperMode()){paint();return}if(!frame)frame=root.requestAnimationFrame(paint)};zoom.onchange=()=>{if(frame)root.cancelAnimationFrame(frame);paint()};paint()}
 // V5.99.8: fit text in template coordinates, independent of scroll and zoom.
 // The saved value is never changed; only the preview/PDF font size is adjusted.
 const paperTextGeometry=new WeakMap();let paperTextCanvas=null,paperTextMeasure=null;
 function initPaperText(cell,def,page){
  if(def.type==='photo')return;
  const base=Math.max(.7*page.width/100,def.fontSize);
  paperTextGeometry.set(cell,{base,pageWidth:page.width,w:def.w*page.width,h:def.h*page.height,
   weight:def.type==='checkbox'?'900':def.key==='bbbtSerial'?'700':def.fontWeight||'400',
   style:def.fontStyle||'normal',wrap:def.type==='textarea'||def.key==='bbbtFlight'});
  const wrap=paperTextGeometry.get(cell).wrap;
  cell.style.setProperty('white-space',wrap?'pre-wrap':'pre','important');
  cell.style.setProperty('overflow-wrap',wrap?'anywhere':'normal','important');
  cell.style.setProperty('word-break','normal','important');
  cell.style.setProperty('letter-spacing','normal','important');
  cell.style.setProperty('line-height','1.03','important');
  cell.style.setProperty('-webkit-text-size-adjust','none','important');
  cell.style.setProperty('text-size-adjust','none','important');
 }
 function fittedPaperSize(g,value){
  if(!value||!g.w||!g.h)return g.base;
  const c=paperTextCanvas||(paperTextCanvas=document.createElement('canvas').getContext('2d'));
  if(!c)return g.base;
  const font=size=>g.style+' '+g.weight+' '+size+'px "Times New Roman", serif';
  c.font=font(g.base);
  const lines=value.split(/\r\n|\r|\n/),width=Math.max(0,...lines.map(x=>{const m=c.measureText(x);return Math.max(m.width,(m.actualBoundingBoxLeft||0)+(m.actualBoundingBoxRight||0))}));
  const metrics=c.measureText('Mg'),lineHeight=Math.max(g.base*1.14,(metrics.fontBoundingBoxAscent||0)+(metrics.fontBoundingBoxDescent||0));
  const w=g.w*.95,h=g.h*.96;
  const unwrapped=Math.min(g.base,g.base*w/Math.max(width,.01),g.base*h/Math.max(lineHeight*lines.length,.01));
  if(!g.wrap||unwrapped>=g.base)return Math.max(.01,unwrapped);
  // Measure wrapped paragraphs only when too large for their box. The isolated
  // measuring node uses native template pixels and is never part of the editor.
  if(!paperTextMeasure){
   paperTextMeasure=document.createElement('div');
   paperTextMeasure.style.cssText='position:fixed;left:-100000px;top:0;visibility:hidden;pointer-events:none;contain:layout style paint;box-sizing:content-box;display:block;padding:0;margin:0;border:0;height:auto;min-height:0;max-height:none;max-width:none;white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal;letter-spacing:normal;line-height:1.14;text-size-adjust:none;-webkit-text-size-adjust:none';
   paperTextMeasure.setAttribute('aria-hidden','true');document.body.append(paperTextMeasure);
  }
  const probe=paperTextMeasure;probe.style.width=w+'px';probe.textContent=value;
  const fits=size=>{probe.style.font=font(size);probe.style.lineHeight='1.14';return probe.getBoundingClientRect().height<=h&&probe.scrollWidth<=w+1};
  let low=Math.max(.01,unwrapped),high=g.base;
  if(fits(high))return high;
  for(let i=0;i<12;i++){const mid=(low+high)/2;if(fits(mid))low=mid;else high=mid}
  return low;
 }
 function setPaperText(cell,value){
  value=String(value??'');
  const g=paperTextGeometry.get(cell);
  if(g&&g.value!==value){
   g.value=value;const size=fittedPaperSize(g,value);
   cell.style.setProperty('font-size',(size/g.pageWidth*100)+'cqw','important');
  }
  if(cell.textContent!==value||cell.firstElementChild)cell.textContent=value;
 }
 function paper(f,values,editable=false){requireForm(f.id);const wrap=el('div',null,'er371-paper-wrap');for(const page of visiblePages(f,values)){const sheet=el('div',null,'er371-paper');sheet.style.aspectRatio=page.width+'/'+page.height;const img=el('img');img.erReady=setTemplateImage(img,page.image);img.erReady.catch(()=>{img.alt='Không tải được ảnh mẫu';});img.alt=page===ULD_PHOTO_PAGE?'Phụ lục ảnh mạc ULD':f.code+' – '+page.id;sheet.append(img);for(const def of pageFields(f,page,values)){const v=values[def.key];const n=el(editable&&def.type!=='photo'&&def.key!=='bbbtSerial'?'button':'div',null,'er371-cell');n.dataset.fieldKey=def.key;if(def.type==='checkbox')n.classList.add('er397-paper-check');if(def.key==='bbbtFlight')n.classList.add('er399-flight-no');if(def.key==='bbbtSerial')n.classList.add('er399-serial-paper');if(editable&&def.type!=='photo'&&def.key!=='bbbtSerial'){n.type='button';n.dataset.fieldKey=def.key;n.title=def.label;n.setAttribute('aria-label',def.label);if(def.type==='checkbox'){n.setAttribute('aria-pressed',String(v===true));n.onclick=()=>{if(busy||!docId)return;guard();if(formId==='fsags54'){const v=fields[def.key];fields[def.key]=v===true||v==='OK'?'X':v==='X'?'N/A':v==='N/A'||v==='NA'?'':true}else if(fields[def.key]===true)delete fields[def.key];else fields[def.key]=true;setPaperText(n,checkText(fields[def.key]));n.setAttribute('aria-pressed',String(fields[def.key]===true));markEdited();queueLocalDraft();const status=$('v300Page')?.querySelector('.er386-current small');if(status)status.textContent='BẢN NHÁP'+(rev?' · Lần '+rev:'')+' · TỰ LƯU'}}else n.onclick=()=>{if(!legacyNumericWizard(def))editField(def)}}n.style.cssText='left:'+100*def.x+'%;top:'+100*def.y+'%;width:'+100*def.w+'%;height:'+100*def.h+'%;font-size:'+Math.max(.7,def.fontSize/page.width*100)+'cqw;text-align:'+(def.align||'left')+';font-weight:'+(def.type==='checkbox'?'900':def.fontWeight||'400')+';font-style:'+(def.fontStyle||'normal');initPaperText(n,def,page);if(def.type==='signature'&&signatureValue(v)||def.type==='photo'&&photoValue(v)){const sign=el('img');sign.src=v;sign.alt=def.type==='photo'?'Ảnh minh chứng':'Chữ ký';n.append(sign)}else setPaperText(n,def.key==='bbbtSerial'?(v?'SERI: '+v:''):def.type==='checkbox'?checkText(v):String(formDateDisplay(def,v)??''));sheet.append(n)}wrap.append(sheet);if(editable&&!desktopPaperMode())queueMicrotask(()=>installSharedPage(sheet,page))}return wrap}
 function editField(def,afterEdit){if(!docId||busy)return;const fastTime=def.type==='time'&&!afterEdit;const dialog=el('dialog',null,'er371-dialog'+(fastTime?' er-fast-time':''));document.body.append(dialog);dialog.append(el('h3',def.label));const oldFields={...fields},current=fields[def.key],had=Object.hasOwn(fields,def.key),oldDirty=dirty,oldCompleted=completedAt,oldExported=exportedAt,identity=docId;let get,applyOwn;
 if(def.type==='signature'){const canvas=el('canvas');canvas.width=640;canvas.height=220;canvas.style.cssText='width:100%;max-width:640px;border:1px solid #789;touch-action:none;background:white';dialog.append(canvas);const c=canvas.getContext('2d');c.strokeStyle='#003b8e';c.lineWidth=3;c.lineCap='round';let draw=false,changed=false;const pos=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height]};canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);draw=true;changed=true;c.beginPath();c.moveTo(...pos(e));c.lineTo(...pos(e));c.stroke()};canvas.onpointermove=e=>{if(draw){c.lineTo(...pos(e));c.stroke()}};canvas.onpointerup=canvas.onpointercancel=()=>{draw=false;activePopup?.capture()};button('Xóa nét ký',()=>{c.clearRect(0,0,640,220);changed=true;activePopup?.capture()},dialog);if(signatureValue(current)){const i=new Image();i.onload=()=>c.drawImage(i,0,0,640,220);i.src=current}get=()=>changed?canvas.toDataURL('image/png'):current||'';applyOwn=async p=>{if(!signatureValue(p.signature))throw Error('Chưa khai báo chữ ký cá nhân trên máy.');if(!confirm('Xác nhận dùng chữ ký của chính bạn tại ô '+def.label+'?'))return;const im=new Image();im.src=p.signature;await im.decode();if(docId!==identity||ctx()?.userId!==owner)return;c.clearRect(0,0,640,220);const k=Math.min(640/im.naturalWidth,220/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;c.drawImage(im,(640-w)/2,(220-h)/2,w,h);changed=true;activePopup?.capture()};
 }else if(def.type==='checkbox'){const n=select([['','Chưa ghi nhận'],['yes','✓'],['no','NIL'],['N/A','N/A'],['/','/']],current===true?'yes':current===false||current==='NIL'?'no':current==='N/A'||current==='/'?current:'');dialog.append(n);get=()=>n.value==='yes'?true:n.value==='no'?false:n.value}
 else{const n=def.type==='textarea'?el('textarea'):input('text','');n.value=formDateDisplay(def,current)??'';bindUppercase(n,def);if(def.type==='number')n.inputMode='decimal';else if(def.type==='time')n.inputMode='numeric';if(def.type==='computed'&&/^(?:f421_)?b[123]TOTAL$/.test(def.key)){n.readOnly=true;dialog.append(el('p','TOTAL tự tính từ ADL + CHD + INF khi đủ số liệu.'))}else if(def.type==='computed')dialog.append(el('p','Trường dẫn xuất: chỉ ghi giá trị đã xác minh.'));dialog.append(n);get=()=>n.value;if(personalNameField(def))applyOwn=async p=>{if(!p.fullName)throw Error('Chưa khai báo họ tên cá nhân trên máy.');n.value=upperField(def,p.fullName);activePopup?.capture()}}
 if(applyOwn)button(def.type==='signature'?'DÙNG CHỮ KÝ CỦA TÔI':'DÙNG HỌ TÊN CỦA TÔI',async()=>{const c=guard(),p=await(standalone?ownPersonal(c):cachePersonal(c));if(docId===identity&&ctx()?.userId===c.userId)await applyOwn(p)},dialog);
 const b=row(dialog),visibleKeys=new Set([...($('v300Page')?.querySelectorAll('button.er371-cell')||[])].map(n=>n.dataset.fieldKey));const defs=fastTime?orderedTimeFields(form(),form().fields.filter(x=>x.type==='time'&&visibleKeys.has(x.key))):afterEdit?form().fields:orderedTimeFields(form(),form().fields.filter(x=>['text','textarea','number'].includes(x.type)&&x.key!=='bbbtSerial'&&visibleKeys.has(x.key)),false),idx=defs.findIndex(x=>x.key===def.key);
 const popupStatus=el('small',null,'er500-popup-status');popupStatus.setAttribute('role','status');dialog.insertBefore(popupStatus,b);
 const capture=()=>{if(docId!==identity||!formsActive()||ctx()?.userId!==owner)return;const v=get();if(unifiedFieldValue(def,v)===null){dialog.querySelector('input,textarea')?.setAttribute('aria-invalid','true');return}dialog.querySelector('input,textarea')?.removeAttribute('aria-invalid');applyFormPatch({[def.key]:v})};
 activePopup={capture};dialog.addEventListener('input',capture);dialog.addEventListener('change',capture);showSaveState();
 const close=()=>{activePopup=null;dialog.close();dialog.remove()};
 const commit=async next=>{capture();if(dialog.querySelector('[aria-invalid="true"]'))throw Error('Giá trị chưa hợp lệ. Kiểm tra lại ô nhập.');if(next&&!afterEdit){close();updateEditorStatus();editField(next);return}await flushDraft();close();if(quickOpen||!$('v300Page')?.querySelector('.er371-paper'))render();else updateEditorStatus();if(afterEdit)await afterEdit()};
 const cancel=async()=>{if(docId!==identity||ctx()?.userId!==owner){close();return}if(String(fields[def.key]??'')!==String(current??'')){fields={...oldFields};dirty=oldDirty;completedAt=oldCompleted;exportedAt=oldExported;activePopup=null;await queueLocalDraft(true);if(pendingDraft?.key===draftIdentity())throw Error('Chưa lưu được thao tác hoàn tác.')}close();render();if(afterEdit)await afterEdit()};
 if(fastTime){let moving=false;const entry=dialog.querySelector('input');entry.placeholder='HHMM';entry.autocomplete='off';entry.setAttribute('enterkeyhint',idx===defs.length-1?'done':'next');entry.setAttribute('aria-label',def.label);entry.dataset.fieldKey=def.key;const hint=el('small','Tab: ô tiếp · Shift+Tab: ô trước · Esc: hủy','er-fast-time-hint');dialog.insertBefore(hint,popupStatus);const advance=async(dir)=>{if(moving||dir<0&&idx===0)return;moving=true;try{await commit(dir===0?null:defs[idx+dir]||null)}catch(e){hint.textContent=e.message;entry.focus()}finally{moving=false}};entry.addEventListener('keydown',e=>{if(e.isComposing||!['Tab','Enter'].includes(e.key))return;e.preventDefault();void advance(e.key==='Tab'&&e.shiftKey?-1:1)});button('TIẾP',()=>advance(1),b).classList.add('er-fast-next');button('XONG',()=>advance(0),b);dialog.addEventListener('cancel',e=>{e.preventDefault();if(!moving)void cancel().catch(e=>msg(e.message,true))});dialog.showModal();entry.focus();entry.select();return}
 button(afterEdit?'LƯU & KIỂM TRA LẠI':'Lưu ô',()=>commit(null),b);if(!afterEdit&&idx>=0&&idx+1<defs.length)button('LƯU & Ô TIẾP',()=>commit(defs[idx+1]),b);button('Hủy',cancel,b);dialog.addEventListener('cancel',e=>{e.preventDefault();void cancel().catch(e=>msg(e.message,true))});dialog.showModal();const entry=dialog.querySelector('input,textarea,select');entry?.focus();if(entry&&['INPUT','TEXTAREA'].includes(entry.tagName))entry.select();
 if(entry&&!afterEdit&&idx>=0){let moving=false;entry.dataset.fieldKey=def.key;entry.setAttribute('enterkeyhint',idx===defs.length-1?'done':'next');entry.setAttribute('aria-label',def.label);
 entry.addEventListener('keydown',async e=>{if(e.isComposing||!(e.key==='Tab'||e.key==='Enter'&&entry.tagName!=='TEXTAREA'))return;e.preventDefault();if(moving||e.shiftKey&&e.key==='Tab'&&idx===0)return;moving=true;try{await commit(defs[idx+(e.key==='Tab'&&e.shiftKey?-1:1)]||null)}catch(err){popupStatus.textContent=err.message;entry.focus()}finally{moving=false}});
 }else if(afterEdit&&entry&&entry.tagName==='INPUT')entry.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();void commit(null).catch(err=>msg(err.message,true))}})}

 // Paint precisely the text lines laid out by the browser, not a second field-coordinate layout.
 async function rasterVisiblePage(sheet,p){
 const bg=sheet.querySelector(':scope > img');if(!bg)throw Error('Không tìm thấy trang biểu mẫu đang hiển thị.');
 await bg.erReady;if(!bg.complete||!bg.naturalWidth)await bg.decode();if(document.fonts?.ready)await document.fonts.ready;
 const decoded=new Map();await Promise.all([...sheet.querySelectorAll('.er371-cell img')].map(async i=>{const src=i.getAttribute('src');if(signatureValue(src))decoded.set(i,await decodeSignature(src));else if(!i.complete||!i.naturalWidth)await i.decode()}));
 const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
 const bounds=sheet.getBoundingClientRect();if(!bounds.width||!bounds.height)throw Error('Biểu mẫu chưa hiển thị đầy đủ.');
 const canvas=el('canvas');canvas.width=p.width;canvas.height=p.height;const c=canvas.getContext('2d');const sx=p.width/bounds.width,sy=p.height/bounds.height;c.scale(sx,sy);
 const local=r=>({x:r.left-bounds.left,y:r.top-bounds.top,w:r.width,h:r.height});
 function containedImage(img){const r=local(img.getBoundingClientRect()),source=decoded.get(img)||img;const fit=getComputedStyle(img).objectFit;let w=r.w,h=r.h;if(fit==='contain'){const k=Math.min(w/source.naturalWidth,h/source.naturalHeight);w=source.naturalWidth*k;h=source.naturalHeight*k}c.drawImage(source,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h)}
 c.fillStyle='#fff';c.fillRect(0,0,bounds.width,bounds.height);containedImage(bg);
 for(const cell of sheet.querySelectorAll('.er371-cell')){
 const box=local(cell.getBoundingClientRect());if(!box.w||!box.h)continue;const image=cell.querySelector('img'),text=cell.textContent;if(!image&&!text)continue;
 c.save();c.beginPath();c.rect(box.x,box.y,box.w,box.h);c.clip();
 if(image){containedImage(image);c.restore();continue}
 const style=getComputedStyle(cell),size=parseFloat(style.fontSize);c.font=[style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(' ');c.fillStyle=cell.classList.contains('er397-paper-check')?'#003b8e':cell.dataset.er396Ink||style.color;c.textBaseline='alphabetic';c.textAlign='left';if('fontKerning'in c)c.fontKerning=style.fontKerning;if('letterSpacing'in c)c.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing;
 if(cell.dataset.fieldKey==='bbbtSerial'){const m=c.measureText(text),a=m.actualBoundingBoxAscent??size*.8,b=m.actualBoundingBoxDescent??size*.2,ink=Math.max(1,a+b),fit=Math.min(1,(box.h*.80)/ink,(box.w*.97)/Math.max(1,m.width));c.translate(box.x+box.w*.99,box.y+box.h/2);c.scale(fit,fit);c.textAlign='right';c.fillText(text,0,(a-b)/2);c.restore();continue}
 // A DOM range reports each wrapped line's actual position, including native button alignment.
 const walker=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);let node;while((node=walker.nextNode())){
 const segments=segmenter?[...segmenter.segment(node.data)].map(x=>({text:x.segment,index:x.index})):Array.from(node.data).map((text,i,a)=>({text,index:a.slice(0,i).join('').length}));
 const range=document.createRange(),lines=[];let line=null;
 for(const seg of segments){if(seg.text==='\n'||seg.text==='\r\n'){line=null;continue}range.setStart(node,seg.index);range.setEnd(node,seg.index+seg.text.length);const r=range.getBoundingClientRect();if(!r.height||!r.width)continue;
 if(!line||Math.abs(r.top-line.top)>.5){line={top:r.top,left:r.left,right:r.right,text:seg.text,height:r.height};lines.push(line)}else{line.left=Math.min(line.left,r.left);line.right=Math.max(line.right,r.right);line.text+=seg.text}}
 const metrics=c.measureText('Mg');const ascent=metrics.fontBoundingBoxAscent??size*.8,descent=metrics.fontBoundingBoxDescent??size*.2;
 for(const l of lines){const y=l.top-bounds.top+(l.height-ascent-descent)/2+ascent;c.fillText(l.text,l.left-bounds.left,y)}
 }
 c.restore();
 }
 return canvas
 }
 // One retained bitmap per displayed page: the PDF embeds the same bitmap, not a second layout.
 const sharedPages=new Set();let lastPaperInteraction=0;
 root.addEventListener('scroll',()=>{if(sharedPages.size)lastPaperInteraction=performance.now()},{capture:true,passive:true});
 root.addEventListener('input',()=>{if(sharedPages.size)lastPaperInteraction=performance.now()},{capture:true,passive:true});
 function stopSharedPages(){for(const x of sharedPages)x.stop();sharedPages.clear()}
 function installSharedPage(sheet,page){
 if(!sheet.isConnected||sheet.erSharedPage)return;
 for(const cell of sheet.querySelectorAll('.er371-cell'))cell.dataset.er396Ink=getComputedStyle(cell).color;
 const surface=el('canvas',null,'er396-surface');surface.setAttribute('aria-hidden','true');
 let pending=null,dirty=true,stopped=false,paintedWidth=0,paintedHeight=0,generation=0,encoded=null,prepareTimer=0,paintTimer=0;
 // While editing, native DOM cells are the immediate preview. Rasterize only once interaction settles; PDF forces exact current raster.
 const schedulePaint=()=>{clearTimeout(paintTimer);if(stopped||pending||desktopPaperMode())return;paintTimer=setTimeout(()=>{if(stopped||!sheet.isConnected||desktopPaperMode())return;if(document.querySelector('dialog[open]')||performance.now()-lastPaperInteraction<300){schedulePaint();return}void flush().catch(()=>{})},320)};
 const invalidate=()=>{dirty=true;encoded=null;clearTimeout(prepareTimer);sheet.classList.remove('er396-painted');surface.style.setProperty('display','none','important');schedulePaint()};
 const mutation=new MutationObserver(records=>{if(records.some(isCellChange))invalidate()});
 function isCellChange(r){const target=r.target.nodeType===Node.TEXT_NODE?r.target.parentElement:r.target;return !!target?.closest?.('.er371-cell')}
 mutation.observe(sheet,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['src']});
 const resize=new ResizeObserver(()=>{if(!sheet.isConnected){stop();return}const b=sheet.getBoundingClientRect();if(Math.abs(b.width-paintedWidth)>.05||Math.abs(b.height-paintedHeight)>.05)invalidate()});
 resize.observe(sheet);
 function stop(){stopped=true;clearTimeout(prepareTimer);clearTimeout(paintTimer);encoded=null;resize.disconnect();mutation.disconnect();sharedPages.delete(job);if(sheet.erSharedPage===job)delete sheet.erSharedPage;sheet.classList.remove('er396-painted');surface.remove();surface.width=0;surface.height=0}
 async function flush(){
 clearTimeout(paintTimer);
 if(stopped||!sheet.isConnected)throw Error('Trang biểu mẫu đã đóng.');
 if(mutation.takeRecords().some(isCellChange))dirty=true;
 const b=sheet.getBoundingClientRect();if(Math.abs(b.width-paintedWidth)>.05||Math.abs(b.height-paintedHeight)>.05)dirty=true;
 if(pending){await pending;return flush()}
 if(!dirty&&surface.isConnected)return surface;
 if(!b.width||!b.height)throw Error('Biểu mẫu chưa hiển thị đầy đủ.');
 pending=(async()=>{while(dirty&&!stopped&&sheet.isConnected){dirty=false;const layout=sheet.getBoundingClientRect(),raster=await rasterVisiblePage(sheet,page);if(stopped||!sheet.isConnected)throw Error('Trang biểu mẫu đã thay đổi.');
 if(mutation.takeRecords().some(isCellChange))dirty=true;
 const current=sheet.getBoundingClientRect();if(Math.abs(current.width-layout.width)>.05||Math.abs(current.height-layout.height)>.05){dirty=true;continue}
 surface.width=raster.width;surface.height=raster.height;surface.getContext('2d').drawImage(raster,0,0);
 if(!surface.isConnected)sheet.append(surface);surface.style.removeProperty('display');sheet.classList.add('er396-painted');paintedWidth=current.width;paintedHeight=current.height;generation++;encoded=null;
 }} )();
 try{await pending;if(!stopped&&!desktopPaperMode()&&sheet.querySelector('.er371-cell img')){clearTimeout(prepareTimer);prepareTimer=setTimeout(()=>{if(!stopped&&!dirty&&!document.querySelector('dialog[open]')&&performance.now()-lastPaperInteraction>=300)void jpeg().catch(()=>{})},350)}return surface}catch(e){dirty=true;encoded=null;sheet.classList.remove('er396-painted');surface.remove();throw e}finally{pending=null}
 }
 async function jpeg(){
 const canvas=await flush(),stamp=generation;
 if(!encoded||encoded.stamp!==stamp){const task=new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Không tạo được trang PDF.')),'image/jpeg',.98));encoded={stamp,task};task.catch(()=>{if(encoded?.task===task)encoded=null})}
 const blob=await encoded.task;
 await flush();if(stamp!==generation)return jpeg();return blob
 }
 const job={flush,jpeg,stop};sheet.erSharedPage=job;sharedPages.add(job);schedulePaint()
 }
 // V5.1: local PC extension bridge; regular download remains independent.
 function fdsRequest(op,payload,timeout=1500){
  return new Promise((resolve,reject)=>{
   const id=crypto.randomUUID(),origin=location.origin;
   let timer;const cleanup=()=>{clearTimeout(timer);window.removeEventListener('message',receive)};
   function receive(e){if(e.source!==window||e.origin!==origin||e.data?.channel!=='SAGS-FDS-RESPONSE'||e.data.id!==id)return;cleanup();const r=e.data.response;if(r?.ok)resolve(r);else reject(Error(r?.error||'Tiện ích FDS chưa sẵn sàng'))}
   window.addEventListener('message',receive);timer=setTimeout(()=>{cleanup();reject(Error('Không có phản hồi từ tiện ích FDS'))},timeout);
   window.postMessage({channel:'SAGS-FDS-REQUEST',id,op,payload},origin)
  })
 }
 const fdsPrefKey=uid=>localKey('fds-enabled',uid);
 const fdsAutoKey=uid=>localKey('fds-auto-enabled-v2',uid);
 const fdsReceiptKey=(uid,doc)=>localKey('fds-receipt',uid,doc);
 function isFdsPC(){
  const nav=window.navigator,ua=nav.userAgent||'',platform=nav.platform||'';
  if(nav.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Mobile|Windows Phone|Silk|Kindle|Tablet/i.test(ua))return false;
  if(/Mac/i.test(platform+' '+ua)&&(nav.maxTouchPoints||0)>1)return false;
  return matchMedia('(any-pointer:fine)').matches;
 }
 async function fdsSettings(host){
  if(!window.SagsFdsV51||!isFdsPC())return;
  const c=guard(),identity=docId,flight=flightSnapshot(),targets=window.SagsFdsV51.targets(flight);
  const detail=el('details',null,'er510-fds');detail.open=false;detail.append(el('summary','FDS · ARR / DEP · CR'));
  const box=el('div');detail.append(box);host.append(detail);
  const label=el('label'),check=el('input');check.type='checkbox';check.disabled=true;label.append(check,document.createTextNode(' Đưa PDF vào hàng đợi FDS trên PC sau khi xuất'));box.append(label);
  const autoLabel=el('label'),auto=el('input');auto.type='checkbox';auto.disabled=true;autoLabel.append(auto,document.createTextNode(' AUTO FDS: tự mở, tìm chuyến và upload CR sau khi xuất PDF'));box.append(autoLabel);
  const hint=el('p','Đang kiểm tra tiện ích PC…','er510-status');box.append(hint);
  for(const t of targets)box.append(el('small',t.kind+' · '+t.flight+' · '+(t.date||'Chưa xác định ngày')+' · '+t.route+' · '+t.reg+(t.ready?'':' · '+t.reason)+(t.regWarning?' · ⚠ '+t.regWarning:'')));
  const link=el('a','Tải tiện ích Cốc Cốc / Chrome / Edge V2.0.15 (ZIP)');link.href=new URL('SAGS-FDS-UPLOAD-V2.0.15.zip',document.baseURI).href;link.download='SAGS-FDS-UPLOAD-V2.0.15.zip';box.append(link);
  const fds=el('a','Mở FDS');fds.href='https://web.sagscxr.vn/FDS/FileDoc/';fds.target='_blank';fds.rel='noopener noreferrer';box.append(fds);
  const enabled=await localRecord(fdsPrefKey(c.userId));if(!detail.isConnected||ctx()?.userId!==c.userId)return;
  check.checked=enabled===true;check.disabled=false;auto.checked=check.checked&&await localRecord(fdsAutoKey(c.userId))===true;
  check.onchange=async()=>{try{if(ctx()?.userId!==c.userId)throw Error('Tài khoản đã thay đổi');await localRecord(fdsPrefKey(c.userId),check.checked);if(!check.checked){auto.checked=false;await localRecord(fdsAutoKey(c.userId),false)}hint.textContent=check.checked?'Đã bật hàng đợi PDF FDS trên PC.':'Đã tắt hàng đợi; xuất PDF vẫn bình thường.'}catch(e){check.checked=!check.checked;hint.textContent=e.message}};
  auto.onchange=async()=>{try{if(ctx()?.userId!==c.userId)throw Error('Tài khoản đã thay đổi');if(auto.checked){check.checked=true;await localRecord(fdsPrefKey(c.userId),true)}await localRecord(fdsAutoKey(c.userId),auto.checked);hint.textContent=auto.checked?'AUTO FDS đã bật. Xuất PDF sẽ tự mở FDS; cần phiên đăng nhập FDS và hồ sơ khớp.':'AUTO FDS đã tắt; vẫn có thể dùng hàng đợi thủ công.'}catch(e){auto.checked=!auto.checked;hint.textContent=e.message}};
  try{const ping=await fdsRequest('ping');auto.disabled=!['2.0.14','2.0.15'].includes(ping.version);hint.textContent=auto.disabled?'Tiện ích cũ: cài lại ZIP V2.0.15 để bật AUTO FDS.':'Tiện ích V'+ping.version+' đã kết nối. Bật AUTO FDS một lần nếu muốn tự upload.'}catch{hint.textContent='Chưa kết nối tiện ích PC. PDF vẫn tải xuống bình thường.'}
  const receipt=await localRecord(fdsReceiptKey(c.userId,identity));if(detail.isConnected&&ctx()?.userId===c.userId&&receipt?.note)box.append(el('small',receipt.note));
 }
 async function queueFdsPDF(blob,filename,f,uid,doc,formCode){
  if(!window.SagsFdsV51||!isFdsPC())return '';
  const inherited=await localRecord(localKey('handover-fds-review',uid,doc));if(inherited&&!confirm('Hồ sơ nhận giao ca. '+inherited.note+'\nĐã kiểm tra CR trên FDS thực tế và xác nhận cần upload lần này?'))return 'PDF đã lưu. Không tự upload FDS hồ sơ giao ca khi chưa xác nhận.';
  if(await localRecord(fdsPrefKey(uid))!==true)return 'PDF đã lưu. FDS đang tắt; bật AUTO FDS trong mục FDS · ARR / DEP · CR nếu muốn tự upload.';
  if(ctx()?.userId!==uid)return '';
  const targets=window.SagsFdsV51.targets(f);if(!targets.length)return 'FDS: chưa có ARR/DEP; PDF đã tải xuống.';
  try{
   const ping=await fdsRequest('ping');const enabled=await localRecord(fdsAutoKey(uid))===true;const auto=['2.0.14','2.0.15'].includes(ping.version)&&enabled;if(enabled&&!auto)return 'PDF đã lưu. Tiện ích FDS đang là '+ping.version+'; cập nhật V2.0.15 rồi xuất lại PDF.';if(blob.size>24*1024*1024)throw Error('PDF vượt 24 MB');
   const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)});
   const flight=Object.fromEntries(['service_date','arrival','departure','arrival_route','departure_route','aircraft_reg','sta_min','std_min','manual'].map(k=>[k,f[k]]));
   const result=await fdsRequest('enqueue',{base64,filename,flight,form:formCode,auto},15000);
   const note=result.auto?.started?'AUTO FDS: đã chuyển '+result.count+' đích vào hàng đợi; '+(result.auto.queued?'đang chờ phiên đang chạy.':'đã mở tab FDS.'):'FDS: đã đưa '+result.count+' đích vào hàng đợi PC. '+(auto?(result.auto?.note||'Không khởi động được AUTO FDS.'):'AUTO FDS chưa bật. Mở mục FDS để bật.');
   await localRecord(fdsReceiptKey(uid,doc),{at:new Date().toISOString(),note,targets:result.targets});return note
  }catch(e){return 'FDS: chưa đưa vào hàng đợi ('+e.message+'). PDF đã tải xuống; giữ file để gửi thủ công.'}
 }

 // SMART FORM CHECK V5.35 — deterministic local checks; no network or automatic edits.
 function smartFormScope(id,v,flight={}){
  const arr=!!flight?.arrival,dep=!!flight?.departure,pre=id==='fsags421'?'f421_':id==='fsags551'?'f551_':'';
  if(['fsags54','fsags94'].includes(id))return 'DEP';if(id==='bbbt')return 'ALL';
  if(arr&&!dep)return 'ARR';if(dep&&!arr)return 'DEP';
  if(v[pre+'departure']===true||v[pre+'departureOnly']===true)return 'DEP';
  if(v[pre+'nightStop']===true||v[pre+'arrivalOnly']===true)return 'ARR';
  if(['fsags421','fsags423'].includes(id)){
   if(v[pre+'sigArr']&&!v[pre+'sigDep']&&!v[pre+'h21Start'])return 'ARR';
   if(v[pre+'sigDep']&&!v[pre+'sigArr']&&!v[pre+'h7Start'])return 'DEP';
  }
  return 'BOTH';
 }
 function smartFormCheck(f,v,flight={},scope='BOTH'){
  const out=[],defs=new Map(f.fields.map(x=>[x.key,x])),seen=new Set(),id=f.id;
  const arr=scope==='ARR'||scope==='BOTH'||scope==='ALL',dep=scope==='DEP'||scope==='BOTH'||scope==='ALL';
  const str=x=>String(x??'').trim(),na=x=>/^(?:N\/A|NA|\/|NIL|TBA|UNKNOWN|-|—)$/i.test(str(x)),blank=x=>x==null||str(x)==='',actual=x=>!blank(x)&&!na(x)&&x!==false,yes=x=>x===true||x==='OK'||x==='✓',num=x=>/^\d+$/.test(str(x))&&Number.isSafeInteger(Number(x))?Number(x):null;
  const time=x=>{const m=/^([01]?\d|2[0-3]):?([0-5]\d)(\+)?$/.exec(str(x));return m?Number(m[1])*60+Number(m[2])+(m[3]?1440:0):null};
  const add=(code,level,title,keys=[],detail='')=>{keys=[...new Set(keys)].filter(k=>defs.has(k));if(!keys.length||seen.has(code))return;seen.add(code);out.push({code,level,title,keys,detail})};
  const require=(code,title,keys,level='error',predicate=actual)=>{const missing=keys.filter(k=>defs.has(k)&&!predicate(v[k]));if(missing.length)add(code,level,title,missing,missing.map(k=>defs.get(k).label).join(' · '))};
  const numbers=(code,title,keys)=>require(code,title,keys,'error',x=>num(x)!==null);
  const times=(code,title,keys,level='error')=>require(code,title,keys,level,x=>time(x)!==null);
  const checked=(code,title,keys,level='warning')=>require(code,title,keys,level,yes);
  const choose=(code,title,keys,level='error')=>{keys=keys.filter(k=>defs.has(k));if(keys.length&&keys.filter(k=>yes(v[k])).length!==1)add(code,level,title,keys)};
  const normalize=(a,b)=>{let x=time(v[a]),y=time(v[b]);if(x===null||y===null)return null;if(y<x&&x<1440&&y<1440&&x>=18*60&&y<=6*60)y+=1440;return y-x};
  const order=(code,title,a,b,level='warning')=>{if(!defs.has(a)||!defs.has(b))return;const delta=normalize(a,b);if(delta!==null&&delta<0)add(code,level,title,[a,b],str(v[a])+' → '+str(v[b])+'; kiểm tra giờ và ngày thực tế (mở cửa lại nếu có).')};
  const pair=(code,title,a,b,required=false)=>{if(!defs.has(a)||!defs.has(b))return;if(required||actual(v[a])||actual(v[b])){times(code+'M','Thiếu giờ '+title,[a,b]);order(code+'T','Giờ kết thúc '+title+' trước giờ bắt đầu',a,b,'error')}};
  const bag=x=>{const s=str(x).toUpperCase();if(!s||/^(?:N\/A|NA|\/|TBA|UNKNOWN|-|—)$/.test(s))return null;if(/^(?:NIL|0)$/.test(s))return {pcs:0,kg:0};const m=/^(\d+)\s*(?:PCS|PC|P)?\s*[/\-]\s*(\d+(?:[.,]\d+)?)\s*(?:KGS?|K)?$/.exec(s);if(m)return {pcs:+m[1],kg:Number(m[2].replace(',','.'))};return /^\d+(?:[.,]\d+)?\s*(?:PCS|PC|KGS?)?$/.test(s)?{pcs:null,kg:null,positive:Number(s.match(/^\d+(?:[.,]\d+)?/)[0].replace(',','.'))>0}:null};
  const hasLoad=x=>{const b=bag(x);return !!b&&(b.pcs>0||b.kg>0||b.positive===true)};
  const knownLoad=x=>bag(x)!==null;
  const noLoad=x=>{const b=bag(x);return b&&b.pcs===0&&b.kg===0};
  const bagCheck=(code,key)=>{if(!actual(v[key])||!defs.has(key))return;const b=bag(v[key]);if(!b||b.pcs===null||b.kg===null)add(code,'warning','Kiểm tra định dạng PCS/KG',[key]);else if(b.pcs===0&&b.kg>0)add(code,'error','PCS bằng 0 nhưng KG lớn hơn 0',[key]);else if(b.pcs>0&&b.kg===0)add(code,'warning','Có kiện nhưng khối lượng bằng 0',[key])};
  const pcsKg=(code,p,k)=>{numbers(code+'Q','Thiếu PCS/KG đã xác nhận',[p,k]);let a=num(v[p]),b=num(v[k]);if(a===0&&b>0)add(code+'E','error','PCS bằng 0 nhưng KG lớn hơn 0',[p,k]);if(a>0&&b===0)add(code+'W','warning','Có kiện nhưng KG bằng 0',[p,k])};
  const signature=(code,title,a,b)=>require(code,title,[a,b]);
  const same=(code,key,expected,title,clean=s=>str(s).toUpperCase().replace(/[\s-]/g,''))=>{if(actual(v[key])&&actual(expected)&&clean(v[key])!==clean(expected))add(code,'warning',title,[key],'Biểu mẫu: '+str(v[key])+' · Lịch: '+str(expected))};
  const finalPax=(a,b,c,t,code)=>{const ns=[a,b,c].map(k=>num(v[k])),total=num(v[t]);if(ns.every(x=>x!==null)&&total!==null&&ns.reduce((s,n)=>s+n,0)!==total)add(code,'warning','Tổng PAX không khớp ADL/CHD/INF; kiểm tra quy ước tính INF',[a,b,c,t])};
  if(id==='fsags421'||id==='fsags423'){
   const p=id==='fsags421'?'f421_':'',K=k=>p+k,Q=ks=>ks.map(K),g=k=>v[K(k)],is423=id==='fsags423';
   require('CR-ID','Thiếu thông tin nhận diện chuyến',Q(['date','acType','regn']));same('CR-REG',K('regn'),flight.aircraft_reg,'Đăng bạ khác lịch bay');
   choose('CR-TYPE','Chọn một loại phục vụ TURNAROUND / DEPARTURE / NIGHT STOP',Q(['turnaround','departure','nightStop']),'warning');
   if(arr){
    require('CR-ARR-ID','Thiếu thông tin chuyến đến',Q(['fltBefore','route1','bayBefore','sta']));
    same('CR-ARR-FLT',K('fltBefore'),flight.arrival,'Số hiệu ARR khác lịch bay');
    numbers('CR-ARR-PAX','Thiếu số khách đến (0 nếu thực tế không có)',Q(['arrPaxTTL']));
    require('CR-ARR-CLASS','Kiểm tra phân loại C/Y/I của khách đến',Q(['arrPaxC','arrPaxY','arrPaxI']),'warning',x=>num(x)!==null);
    times('CR-ARR-TIME','Thiếu mốc phục vụ ARR',Q(['h5Start','h6Start','h7Start']));
    const pax=num(g('arrPaxTTL')),bags=['priorityBag','yBag'].map(g);
    if(pax>0){pair('CR-ARR-PAX-T','khách xuống tàu',K('h8Start'),K('h8Finish'),true);if(is423){if(!bags.every(knownLoad))add('CR-ARR-BAG-M','error','Có khách đến nhưng chưa khai báo đủ hành lý Priority/Y',Q(['priorityBag','yBag']));else if(bags.every(noLoad))add('CR-ARR-BAG-0','warning','Có '+pax+' khách đến nhưng hành lý bằng 0',Q(['priorityBag','yBag']),'Tình huống hiếm; kiểm tra số liệu hành lý ký gửi.')}}else pair('CR-ARR-PAX-T','khách xuống tàu',K('h8Start'),K('h8Finish'));
    if(is423){for(const k of ['priorityBag','yBag','arrCargo','arrMail'])if(blank(g(k)))add('CR-ARR-DATA-'+k,'warning','Chưa xác nhận số liệu '+defs.get(K(k)).label,[K(k)]);pair('CR-ARR-BAG-T','dỡ hành lý',K('offloadBagStart'),K('offloadBagFinish'),bags.some(hasLoad));pair('CR-ARR-CGO-T','dỡ hàng/mail',K('offloadCargoStart'),K('offloadCargoFinish'),hasLoad(g('arrCargo'))||hasLoad(g('arrMail')))}
    order('CR-ARR-DOOR','DOOR OPEN trước CHOCK ON',K('h5Start'),K('h7Start'));order('CR-ARR-DEB','Khách xuống trước DOOR OPEN',K('h7Start'),K('h8Start'));
    choose('CR-ARR-DELAY','Chọn ARR Delay YES hoặc NO',Q(['arrDelayYes','arrDelayNo']),'warning');if(yes(g('arrDelayYes')))require('CR-ARR-REMARK','ARR Delay YES nhưng thiếu nhận xét',Q(['arrRemarks']),'warning');
    signature('CR-ARR-SIGN','Thiếu họ tên/chữ ký ARR',K('coordArrName'),K('sigArr'));
   }
   if(dep){
    require('CR-DEP-ID','Thiếu thông tin chuyến đi',Q(['fltAfter','route3','bayAfter','std']));same('CR-DEP-FLT',K('fltAfter'),flight.departure,'Số hiệu DEP khác lịch bay');
    numbers('CR-DEP-PAX','Thiếu số khách đi (0 nếu không có)',Q(['depPaxTTL']));
    require('CR-DEP-CLASS','Kiểm tra phân loại C/Y/I của khách đi',Q(['depPaxC','depPaxY','depPaxI']),'warning',x=>num(x)!==null);
    const pax=num(g('depPaxTTL'));const rows=[1,2,3].filter(n=>['ADL','CHD','INF','TOTAL','TotalBags'].some(k=>actual(g('b'+n+k)))||actual(g('boardTime'+n)));const last=rows.at(-1),lastBag=last?g('b'+last+'TotalBags'):null;
    if(pax>0){pair('CR-DEP-PAX-T','boarding',K('h17Start'),K('h17Finish'),true);if(!last)add('CR-DEP-BOARD','error','Có khách đi nhưng chưa có số liệu kết sổ',Q(['boardTime1','b1ADL','b1CHD','b1INF','b1TotalBags']));else if(!knownLoad(lastBag))add('CR-DEP-BAG-M','error','Kết sổ cuối chưa có số liệu hành lý PCS/KG',[K('b'+last+'TotalBags')]);else if(noLoad(lastBag))add('CR-DEP-BAG-0','warning','Có '+pax+' khách đi nhưng không có hành lý',[K('b'+last+'TotalBags')]);}
    if(last&&pax!==null&&num(g('b'+last+'TOTAL'))!==null&&num(g('b'+last+'TOTAL'))!==pax)add('CR-DEP-PAX-MATCH','warning','PAX đi khác tổng kết sổ cuối',Q(['depPaxTTL','b'+last+'TOTAL']),'Kiểm tra cách tính INF và số liệu kết sổ cuối.');
    const load=hasLoad(lastBag)||(is423&&['estimatedBag','depCargo','depMail'].some(k=>hasLoad(g(k))));
    if(load){times('CR-DEP-LIR','Có tải đi nhưng thiếu giờ kiểm tra LIR',Q(['h15Start']));if(is423)require('CR-DEP-LIR-R','Có tải đi nhưng thiếu LIR/NOTOC receive at',Q(['lirNotoc']));}
    if(hasLoad(lastBag)||(is423&&hasLoad(g('estimatedBag')))){times('CR-DEP-MATCH','Có hành lý đi nhưng thiếu BAG MATCHED',Q(['h16Start']));if(is423)pair('CR-DEP-BAG-T','chất hành lý',K('onloadBagStart'),K('onloadBagFinish'),true)}
    if(is423){for(const k of ['depCargo','depMail'])if(blank(g(k)))add('CR-DEP-DATA-'+k,'warning','Chưa xác nhận '+defs.get(K(k)).label,[K(k)]);if(hasLoad(g('depCargo'))||hasLoad(g('depMail'))){pair('CR-DEP-CGO-T','chất hàng/mail',K('onloadCargoStart'),K('onloadCargoFinish'),true);times('CR-DEP-CGO-C','Thiếu giờ Cargo/mail check',Q(['onloadCargoMailTime']));}order('CR-LIR-BAG','Chất hành lý trước giờ kiểm tra LIR',K('h15Start'),K('onloadBagStart'));order('CR-LIR-CGO','Chất hàng trước giờ kiểm tra LIR',K('h15Start'),K('onloadCargoStart'));order('CR-BAG-DOOR','Đóng cửa hầm trước khi hoàn tất chất hành lý',K('onloadBagFinish'),K('h20Start'));order('CR-CGO-DOOR','Đóng cửa hầm trước khi hoàn tất chất hàng',K('onloadCargoFinish'),K('h20Start'))}
    for(const n of rows){const k='b'+n;times('CR-BOARD-T'+n,'Thiếu giờ kết sổ lần '+n,Q(['boardTime'+n]));numbers('CR-BOARD-P'+n,'Thiếu ADL/CHD/INF lần '+n,Q([k+'ADL',k+'CHD',k+'INF']));const ns=['ADL','CHD','INF'].map(s=>num(g(k+s)));if(ns.every(x=>x!==null)&&num(g(k+'TOTAL'))!==ns.reduce((a,b)=>a+b,0))add('CR-BOARD-SUM'+n,'error','Sai tổng ADL + CHD + INF lần '+n,Q([k+'ADL',k+'CHD',k+'INF',k+'TOTAL']));bagCheck('CR-BOARD-BAG'+n,K(k+'TotalBags'));if(n>1&&!rows.includes(n-1))add('CR-BOARD-GAP'+n,'warning','Có kết sổ lần '+n+' nhưng thiếu lần trước',Q(['boardTime'+(n-1),'boardTime'+n]));if(n>1)order('CR-BOARD-ORDER'+n,'Giờ kết sổ lần sau trước lần trước',K('boardTime'+(n-1)),K('boardTime'+n));}
    if(rows.length>1){const n=rows.at(-1),m=rows.at(-2),a='b'+m,b='b'+n;const diff=['ADL','CHD','INF','TotalBags'].filter(k=>actual(g(a+k))&&actual(g(b+k))&&str(g(a+k))!==str(g(b+k)));if(diff.length&&!actual(g('lmcDetails')))add('CR-BOARD-CHANGE','warning','Kết sổ thay đổi: kiểm tra FINAL/LMC',Q(diff.flatMap(k=>[a+k,b+k]).concat('lmcDetails')),diff.map(k=>k+' '+str(g(a+k))+' → '+str(g(b+k))).join(' · '))}
    times('CR-DEP-TIME','Thiếu mốc đóng chuyến DEP',Q(['h18Start','h19Start','h20Start','h21Start','h24Start']));
    times('CR-DEP-SAFETY','Kiểm tra mốc Chock off / Walk around DEP',Q(['h22Start','h23Start']),'warning');
    order('CR-BOARD-DOOR','Boarding hoàn tất sau Door Close',K('h17Finish'),K('h21Start'));order('CR-PUSH-DOOR','Pushback trước Door Close',K('h21Start'),K('h24Start'));order('CR-HOLD-PUSH','Pushback trước khi đóng hầm',K('h20Start'),K('h24Start'));
    for(const [n,l] of [[9,'tiếp nhiên liệu'],[10,'catering'],[11,'vệ sinh']])pair('CR-SVC'+n,l,K('h'+n+'Start'),K('h'+n+'Finish'));
    choose('CR-DEP-DELAY','Chọn DEP Delay YES hoặc NO',Q(['depDelayYes','depDelayNo']),'warning');if(yes(g('depDelayYes')))require('CR-DEP-REASON','DEP Delay YES nhưng thiếu phút/lý do',Q(['depDelayMins','depDelayReason']),'warning');
    if(yes(g('depDelayNo'))&&num(g('depDelayMins'))>0)add('CR-DEP-DELAY-CONFLICT','warning','Delay NO nhưng có số phút delay',Q(['depDelayNo','depDelayMins']));
    for(let n=1;n<=6;n++){const k=is423?'bag'+(n-1):'off',keys=is423?['pcs','dest','tag','notified','uldNo','uldPos','completed','reload','pos'].map(s=>k+s):['Pcs','Dest','Tag','Notified','Uld','Completed','ReloadTime','ReloadPos'].map(s=>k+s+n);if(keys.some(x=>actual(g(x))&&str(g(x))!=='0')){require('CR-OFF'+n,'Offload dòng '+n+' thiếu dữ liệu',Q(keys.slice(0,4).concat(keys[is423?6:5])),'warning');order('CR-OFF-T'+n,'Offload hoàn tất trước thông báo',K(keys[3]),K(keys[is423?6:5]));if(actual(g(keys.at(-2)))||actual(g(keys.at(-1))))require('CR-RELOAD'+n,'Reload thiếu giờ/vị trí',Q(keys.slice(-2)),'warning')}}
    signature('CR-DEP-SIGN','Thiếu họ tên/chữ ký DEP',K('coordDepName'),K('sigDep'));
   }
  }else if(id==='fsags551'){
   const K=k=>'f551_'+k,Q=ks=>ks.map(K),g=k=>v[K(k)];
   require('LS-ID','Thiếu nhận diện chuyến',Q(['date','regn','acType','bay']));same('LS-REG',K('regn'),flight.aircraft_reg,'Đăng bạ khác lịch bay');choose('LS-TYPE','Chọn loại phục vụ',Q(['turnaround','arrivalOnly','departureOnly']),'warning');
   if(arr){require('LS-ARR-ID','Thiếu thông tin ARR',Q(['fltBefore','route1','sta']));require('LS-ARR-ATA','Thiếu ATA thực tế',Q(['ata1']),'warning');for(const [k,l] of [['arrFCBag','inFC'],['arrYBag','inY'],['arrCargo','inCargo']]){if(blank(g(k)))add('LS-DATA-'+k,'warning','Chưa xác nhận '+defs.get(K(k)).label,[K(k)]);pair('LS-ARR-'+l,defs.get(K(k)).label,K(l+'ActualBefore'),K(l+'ActualAfter'),hasLoad(g(k)))}checked('LS-ARR-SAFETY','Kiểm tra an toàn ARR',Q(['fodArr','safetyArr','sequenceArr','walk','comptCheck']));}
   if(dep){require('LS-DEP-ID','Thiếu thông tin DEP',Q(['fltAfter','route3','std']));const loads=['estimatedBag','depCargo','depMail'];for(const k of loads)if(blank(g(k)))add('LS-DEP-DATA-'+k,'warning','Chưa xác nhận '+defs.get(K(k)).label,[K(k)]);
    const baggage=hasLoad(g('estimatedBag')),cargo=hasLoad(g('depCargo'))||hasLoad(g('depMail'));if(baggage||cargo){times('LS-LIR','Có tải đi nhưng thiếu giờ nhận LIR/NOTOC',Q(['lirNotoc']));require('LS-BRIEF','Thiếu Briefing CPM/LIR',Q(['briefing']),'warning');checked('LS-LIR-LATEST','Kiểm tra Latest LIR / restraints',Q(['lirLatest','restraints']));}
    if(baggage)times('LS-BAG-CONF','Thiếu giờ xác nhận Bag Section',Q(['confirmBagSectionActual']));
    if(cargo)times('LS-CGO-CONF','Thiếu giờ xác nhận Planner',Q(['confirmPlannerActual']));
    for(const [k,l] of [['outCargoMailSide','hàng/mail'],['outCargoULD','ULD hàng'],['outBagULD','ULD hành lý']])pair('LS-'+k,l,K(k+'ActualBefore'),K(k+'ActualAfter'));
    times('LS-HOLD','Thiếu giờ đóng cửa hầm',Q(['cargoDoorsClosedActual']),'warning');checked('LS-DEP-SAFETY','Kiểm tra an toàn DEP',Q(['fodDep','safetyDep','sequenceDep','walk','comptCheck']));
    if(yes(g('cargoYes'))){if(!['reasonSpaceout','reasonOverloaded','reasonOthers'].some(k=>yes(g(k))))add('LS-OFF-REASON','warning','Offload cargo YES nhưng thiếu lý do',Q(['reasonSpaceout','reasonOverloaded','reasonOthers']));if(yes(g('reasonOthers')))require('LS-OFF-OTHER','Thiếu lý do khác',Q(['reasonText']))}
    choose('LS-OFF-STATUS','Kiểm tra YES/NO/N/A offload cargo',Q(['cargoYes','cargoNo','cargoNA']),'warning');
    for(let i=1;i<=5;i++){const k=s=>'off'+s+i;const keys=['Pcs','Dest','Tag','Notified','Uld','Completed','ReloadTime','ReloadPos'].map(k);if(keys.some(x=>actual(g(x))&&str(g(x))!=='0')){require('LS-OFF-'+i,'Offload dòng '+i+' thiếu thông tin',Q(keys.slice(0,6)),'warning');order('LS-OFF-T'+i,'Offload hoàn tất trước thông báo',K(k('Notified')),K(k('Completed')));}}
   }
   signature('LS-SIGN','Thiếu tên/chữ ký Loading Staff',K('loadingStaffName'),K('loadingStaffSig'));
  }else if(id==='fsags54'||id==='fsags94'){
   const p=id==='fsags54'?'FSAGS54_':'clc94_',n=id==='fsags54'?36:21;
   require('LP-ID','Thiếu thông tin chuyến', ['flightDate','sector','acType','acReg'].map(k=>p+k));same('LP-REG',p+'acReg',flight.aircraft_reg,'Đăng bạ khác lịch bay');
   const keys=Array.from({length:n},(_,i)=>p+'check_'+String(i+1).padStart(2,'0'));const post=id==='fsags54'?[35]:[21],pending=keys.filter((k,i)=>!post.includes(i+1)&&blank(v[k]));if(pending.length)add('LP-EMPTY','warning','Checklist còn '+pending.length+' mục chưa đánh dấu',pending);
   const x=keys.filter(k=>str(v[k]).toUpperCase()==='X'||v[k]===false);if(x.length)add('LP-X','warning','Checklist có '+x.length+' mục không đạt/chưa xác nhận',x,'Kiểm tra lý do và xử lý thực tế.');
   const core=id==='fsags54'?[1,10,27,28,29,30]:[1,4,11,12,13,15];const skip=core.map(i=>keys[i-1]).filter(k=>na(v[k]));if(skip.length)add('LP-NA','warning','N/A tại mục quan trọng: xác minh điều kiện áp dụng',skip);
   const premature=post.map(i=>keys[i-1]).filter(k=>yes(v[k]));if(premature.length)add('LP-FDS','warning','Mục upload FDS đã đánh dấu: kiểm tra đã thực hiện thực tế',premature);
   if(id==='fsags54'){signature('LP-SIG','Thiếu tên/chữ ký Load Planner',p+'name1',p+'sig1');require('LP-SUP','Kiểm tra tên/chữ ký Supervisor',[p+'name2',p+'sig2'],'warning')}else signature('CLC-SIG','Thiếu Checked by/chữ ký',p+'checkedBy',p+'checkedBySig');
  }else if(id==='tvj_gof_035'){
   require('VJ-ID','Thiếu nhận diện chuyến',['date','flightNumber','acRegistration','station','routing','parkingPosition']);same('VJ-REG','acRegistration',flight.aircraft_reg,'Đăng bạ khác lịch bay');choose('VJ-TYPE','Chọn loại tàu',['acTypeA320','acTypeA321','acTypeB7378'],'warning');
   if(arr){times('VJ-ARR-T','Thiếu giờ ARR',['ata','arrCoordinatorStandby'],'warning');numbers('VJ-ARR-PAX','Thiếu Total PAX LDM',['totalPaxLdm']);pcsKg('VJ-ARR-BAG','arrBaggagePcs','arrBaggageKgs');pcsKg('VJ-ARR-CGO','arrCargoPcs','arrCargoKgs');if(num(v.totalPaxLdm)>0&&num(v.arrBaggagePcs)===0)add('VJ-ARR-BAG0','warning','Có khách đến nhưng hành lý bằng 0',['arrBaggagePcs','totalPaxLdm']);if(num(v.arrBaggagePcs)>0){require('VJ-ARR-BAGLOC','Thiếu vị trí hành lý đến',['arrBaggageLoadedIn'],'warning');pair('VJ-ARR-BAGT','dỡ hành lý','baggageUnloadStart','baggageUnloadFinish',true)}if(num(v.arrCargoPcs)>0){require('VJ-ARR-CGOLOC','Thiếu vị trí cargo đến',['arrCargoLoadedIn'],'warning');pair('VJ-ARR-CGOT','dỡ hàng','cargoUnloadStart','cargoUnloadFinish',true)}}
   if(dep){numbers('VJ-DEP-PAX','Thiếu Final PAX/ADL/CHD/INF',['finalTotalPax','finalAdult','finalChild','finalInfant']);finalPax('finalAdult','finalChild','finalInfant','finalTotalPax','VJ-PAXSUM');pcsKg('VJ-DEP-BAG','psaBaggagePcs','psaBaggageKgs');pcsKg('VJ-DEP-CGO','finalCargoPcs','finalCargoKgs');numbers('VJ-ACTUAL','Thiếu Actual Loaded Baggage PCS',['actualLoadedBaggagePcs']);if(num(v.finalTotalPax)>0){times('VJ-BOARD','Thiếu giờ Check-in closed/Boarding completed',['checkinClosed','boardingComplete']);if(num(v.psaBaggagePcs)===0)add('VJ-DEP-BAG0','warning','Có khách đi nhưng PSA baggage bằng 0',['finalTotalPax','psaBaggagePcs']);}
    if(num(v.psaBaggagePcs)>0||num(v.actualLoadedBaggagePcs)>0||num(v.finalCargoPcs)>0){times('VJ-LIR','Có tải đi nhưng thiếu LIR PRESENT/COMPLETE',['lirPresent','lirComplete']);order('VJ-LIR-T','LIR COMPLETE trước PRESENT','lirPresent','lirComplete');}
    if(num(v.actualLoadedBaggagePcs)>0)pair('VJ-DEP-BAGT','chất hành lý','baggageLoadStart','baggageLoadFinish',true);
    if(num(v.finalCargoPcs)>0){pair('VJ-DEP-CGOT','chất hàng','cargoLoadStart','cargoLoadFinish',true);times('VJ-CGO-DOC','Thiếu giờ nhận chứng từ hàng',['cargoDocumentsReceived'],'warning')}
    if(num(v.psaBaggagePcs)!==null&&num(v.actualLoadedBaggagePcs)!==null&&num(v.psaBaggagePcs)!==num(v.actualLoadedBaggagePcs))add('VJ-BAG-MATCH','warning','PSA baggage khác số kiện thực chất',['psaBaggagePcs','actualLoadedBaggagePcs','offloadBagPcs','irregularityReport']);
    times('VJ-DEP-CLOSE','Thiếu giờ đóng cửa tàu/hầm',['cabinDoorClosed','cargoCompartmentClosed']);order('VJ-BOARD-CLOSE','Boarding hoàn tất sau Door Close','boardingComplete','cabinDoorClosed');order('VJ-BAG-CLOSE','Đóng hầm trước khi chất hành lý xong','baggageLoadFinish','cargoCompartmentClosed');order('VJ-CGO-CLOSE','Đóng hầm trước khi chất hàng xong','cargoLoadFinish','cargoCompartmentClosed');
    for(const [a,b,l] of [['refuelingStart','refuelingComplete','tiếp nhiên liệu'],['potableWaterStart','potableWaterComplete','nước sạch'],['lavatoryStart','lavatoryComplete','lavatory'],['brakeCoolingStart','brakeCoolingComplete','brake cooling'],['gpuStart','gpuComplete','GPU'],['asuStart','asuComplete','ASU'],['acuStart','acuComplete','ACU']])pair('VJ-SVC-'+a,l,a,b);
    if(num(v.offloadBagPcs)>0||num(v.offloadTotalPax)>0){require('VJ-OFF','Offload thiếu thông tin',['offloadConfirmTime','offloadDeliveryTime',...(num(v.offloadBagPcs)>0?['offloadBagTags']:[])],'warning')}
    if(yes(v.notocYes)&&yes(v.notocNo))add('VJ-NOTOC','error','NOTOC YES và NO đồng thời',['notocYes','notocNo']);if((yes(v.wheelchairBattery)||yes(v.dangerousGoodsCargo))&&!yes(v.notocYes))add('VJ-DG','warning','Có DG/Wheelchair Battery: kiểm tra yêu cầu NOTOC',['notocYes','notocNo']);
    for(const k of ['fwdCompartmentChecked','fwdDividerNet','fwdAllRestraints','fwdPlacard','aftCompartmentChecked','aftDividerNet','aftAllRestraints','aftPlacard','loadingWithinLimit']){const t=k.replace(/Checked$/,'')+'Time';if(yes(v[k]))times('VJ-CHECK-'+k,'Thiếu giờ kiểm tra '+defs.get(k).label,[t]);}
   }
   if(yes(v.fodInspectionChecked))times('VJ-FOD','Thiếu giờ kiểm tra FOD',['fodInspectionTime']);if(yes(v.noDamageFound)&&yes(v.damageFound)&&String(v.damageFoundTime||'').toUpperCase()!=='NIL')add('VJ-DAMAGE','error','Damage Found và No Damage Found đồng thời',['damageFound','noDamageFound']);if(yes(v.damageFound)&&String(v.damageFoundTime||'').toUpperCase()!=='NIL')require('VJ-DAMAGE-INFO','Có hư hỏng nhưng thiếu ghi nhận',['damageFoundTime','irregularityReport']);require('VJ-STAFF','Thiếu Name/STAFF ID',['Name','STAFF_ID']);
  }else if(id==='bbbt'){
   require('BB-ID','Thiếu thông tin biên bản',['bbbtSerial','bbbtFlight','bbbtRegn','bbbtAcType','bbbtDateText','bbbtRoute','bbbtReportAt']);if(!['bbbtFoundSorting','bbbtFoundParking','bbbtFoundOther'].some(k=>yes(v[k])))add('BB-PLACE','warning','Chưa xác định vị trí phát hiện',['bbbtFoundSorting','bbbtFoundParking','bbbtFoundOther']);
   for(const [k,d] of [['bbbtFoundOther','bbbtFoundOtherText'],['bbbtFoundWhileOther','bbbtFoundWhileOtherText'],['bbbtDamageOther','bbbtDamageOtherText'],['bbbtHandlingOther','bbbtHandlingOtherText']])if(yes(v[k]))require('BB-'+k,'Chọn Other nhưng chưa mô tả',[d]);
   if(!['bbbtBaggage','bbbtCargo','bbbtMail','bbbtULD'].some(k=>yes(v[k])))add('BB-OBJECT','warning','Chưa xác định đối tượng bất thường',['bbbtBaggage','bbbtCargo','bbbtMail','bbbtULD']);
   require('BB-DETAIL','Thiếu mô tả bất thường',['bbbtDetail']);if(!['bbbtReportRep','bbbtTakePicture','bbbtTape','bbbtHandover','bbbtHandlingOther'].some(k=>yes(v[k])))add('BB-HANDLING','warning','Chưa ghi nhận phương án xử lý',['bbbtReportRep','bbbtTakePicture','bbbtTape','bbbtHandover','bbbtHandlingOther']);
   if(yes(v.bbbtTakePicture)&&!Array.from({length:12},(_,i)=>'bbbtPhoto'+(i+1)).some(k=>actual(v[k])))add('BB-PHOTO','warning','Đã chọn chụp ảnh nhưng chưa có ảnh minh chứng',['bbbtPhoto1']);signature('BB-SIG','Thiếu Agent 1/họ tên',['bbbtPerson1'][0],'bbbtSigAgent1');require('BB-DUTY','Thiếu chức danh Agent 1',['bbbtDuty1'],'warning');require('BB-SIG2','Kiểm tra chữ ký người liên quan',['bbbtSigAgent2','bbbtSigAirline'],'warning');
  }
  return out.sort((a,b)=>(a.level==='error'?0:1)-(b.level==='error'?0:1));
 }
 function smartFdsFlight(flight,scope){if(!flight)return flight;return {...flight,...(scope==='ARR'?{departure:''}:scope==='DEP'?{arrival:''}:{})}}
 async function checkedExport(){if(formId==='bbbt'&&!fields.bbbtSerial)throw Error('Chưa có SERI BBBT. Bấm CẤP SERI BBBT trước khi xuất PDF.');
  const f=form(),id=docId,c=guard(),snapshot=flightSnapshot()||{},initial=smartFormScope(f.id,fields,snapshot);
  const supported=['fsags421','fsags423','fsags551','tvj_gof_035'].includes(f.id);
  const scopes=supported&&snapshot.arrival&&snapshot.departure?['ARR','DEP','BOTH']:[initial];
  const verified=()=>guard().userId===c.userId&&docId===id&&formId===f.id;
  let scope=initial,reviewReason='',editing=false;const inspect=()=>smartFormCheck(f,fields,snapshot,scope);
  // On paired flights confirm the exact scope to prevent sending ARR-only records to DEP.
  const first=inspect();
  if(!first.length&&scopes.length===1)return exportPDF(f,fields,{scope,checked:true,issues:[],returnToFlights:true});
  const dlg=el('dialog',null,'er371-dialog er522-check');document.body.append(dlg);
  dlg.append(el('h3','KIỂM TRA BIỂU MẪU'),el('small',f.code+' · '+[snapshot.arrival,snapshot.departure].filter(Boolean).join('/')));
  const bar=el('div',null,'er522-scopes');dlg.append(bar);const panel=el('div',null,'er522-results');dlg.append(panel);const footer=el('div',null,'er522-footer');dlg.append(footer);
  const close=()=>dlg.close();const draw=()=>{const priorScroll=panel.scrollTop;
   bar.replaceChildren();for(const s of scopes){const b=button(s==='BOTH'?'ARR + DEP':s==='ALL'?'TOÀN BỘ':s,()=>{scope=s;reviewReason='';draw()},bar);b.setAttribute('aria-pressed',String(s===scope))}
   panel.replaceChildren();footer.replaceChildren();const issues=inspect(),errors=issues.filter(x=>x.level==='error'),warnings=issues.filter(x=>x.level==='warning');
   panel.append(el('strong',errors.length+' lỗi cần sửa · '+warnings.length+' điểm cần kiểm tra (chỉ cảnh báo)',errors.length?'er522-error':warnings.length?'er522-warning':'er522-pass'));
   if(!issues.length)panel.append(el('p','Không phát hiện lỗi theo bộ rule hiện tại. Đây không phải xác nhận tuân thủ SOP.'));
   for(const x of issues){const card=el('div',null,'er522-issue');card.dataset.ruleCode=x.code;card.append(el('b',(x.level==='error'?'LỖI · ':'KIỂM TRA · ')+x.title,x.level==='error'?'er522-error':'er522-warning'));if(x.detail)card.append(el('small',x.detail));const cells=el('div',null,'er522-fields');for(const k of x.keys){const def=f.fields.find(d=>d.key===k);if(!def||def.type==='computed')continue;button(quickLabel(def),()=>{if(!verified())throw Error('Hồ sơ đã thay đổi.');if(editing)return;editing=true;try{editField(def,async()=>{editing=false;reviewReason='';if(!verified()){close();return}draw()})}catch(e){editing=false;throw e}},cells).dataset.fieldKey=k}card.append(cells);panel.append(card)}
   const reason=el('textarea');reason.placeholder='Lý do xác nhận các điểm cần kiểm tra (không tự điền NIL)';reason.rows=2;reason.value=reviewReason;reason.oninput=()=>{reviewReason=reason.value};if(issues.length){footer.append(el('p','Vẫn được xuất PDF. Các vấn đề trên chỉ là cảnh báo, không xác nhận biểu mẫu đạt chuẩn.'),reason);reason.placeholder='Ghi chú (không bắt buộc)'}panel.scrollTop=priorScroll;
   button('QUAY LẠI',close,footer);
   button('PDF NHÁP · KHÔNG FDS',async()=>{if(!verified())throw Error('Hồ sơ đã thay đổi.');close();await exportPDF(f,fields,{scope,draft:true,issues,returnToFlights:true})},footer);
   {const b=button(issues.length?'VẪN XUẤT PDF':'XUẤT PDF',async()=>{if(!verified())throw Error('Hồ sơ đã thay đổi.');if(editing)return;close();await exportPDF(f,fields,{scope,checked:true,issues,reason:reason.value.trim(),returnToFlights:true})},footer);b.classList.add('er386-primary')}
  };dlg.addEventListener('close',()=>dlg.remove(),{once:true});draw();dlg.showModal();
 }
 // Return only after a saved revision and a browser download request, never on validation or render failure.
 async function returnAfterPDF(uid,d,id,doc,k){
  if(ctx()?.userId!==uid||day!==d||flightId!==id||docId!==doc||formId!==k||!formsActive()||dirty)return;
  await localRecord(sessionKey(uid),null);
  if(ctx()?.userId!==uid||day!==d||flightId!==id||docId!==doc||formId!==k||!formsActive()||dirty)return;
  serial++;flightId='';docs=[];resumePending=null;resetDoc();render();root.scrollTo(0,0);
 }
 function isIOSPDF(nav){
  return /iPad|iPhone|iPod/i.test(nav.userAgent||'')||
   nav.platform==='MacIntel'&&nav.maxTouchPoints>1;
 }
 function offerIOSPDF(blob,filename){
  const url=URL.createObjectURL(blob);
  const dialog=el('dialog',null,'er371-dialog');
  dialog.setAttribute('aria-label','Lưu PDF');
  dialog.append(el('h3','PDF đã sẵn sàng'),el('p',filename));
  const actions=row(dialog);
  const file=new File([blob],filename,{type:'application/pdf'});
  const data={files:[file]};
  if(navigator.share&&navigator.canShare?.(data)){
   const share=el('button','CHIA SẺ / LƯU TỆP');share.type='button';actions.append(share);
   share.onclick=async()=>{
    try{await navigator.share(data)}
    catch(error){if(error.name!=='AbortError')hint.textContent='Chọn MỞ PDF rồi dùng nút Chia sẻ để lưu tệp.'}
   };
  }
  const open=el('a','MỞ PDF');open.href=url;open.target='_blank';open.rel='noopener';actions.append(open);
  const hint=el('p','Mở PDF để xem hoặc lưu vào Tệp.');dialog.append(hint);
  button('Đóng',()=>dialog.close(),actions);
  dialog.addEventListener('close',()=>{dialog.remove();setTimeout(()=>URL.revokeObjectURL(url),300000)},{once:true});
  document.body.append(dialog);dialog.showModal();
 }
 function deliverPDF(blob,filename){
  if(isIOSPDF(navigator)){offerIOSPDF(blob,filename);return}
  const url=URL.createObjectURL(blob),link=el('a');
  link.href=url;link.download=filename;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 async function createFormPDF(f,values,paperRoot){
 const pages=[];
 const sheets=[...paperRoot.querySelectorAll('.er371-paper')];const selectedPages=visiblePages(f,values);if(sheets.length!==selectedPages.length)throw Error('Mở đúng biểu mẫu trước khi xuất PDF.');
 for(let i=0;i<selectedPages.length;i++){const p=selectedPages[i],sheet=sheets[i];installSharedPage(sheet,p);const job=sheet.erSharedPage;try{const canvas=await sheet.erSharedPage.flush();if(!canvas.isConnected||!sheet.classList.contains('er396-painted'))throw Error('Chưa dựng xong trang hiển thị.');const blob=await sheet.erSharedPage.jpeg();pages.push({w:p.width,h:p.height,bytes:new Uint8Array(await blob.arrayBuffer())})}finally{if(desktopPaperMode())job.stop()}}
 return pdfFromPages(pages);
 }
 function pdfFromPages(pages){
 const enc=new TextEncoder(),chunks=[],offsets=[0];let pos=0;const add=x=>{const b=typeof x==='string'?enc.encode(x):x;chunks.push(b);pos+=b.length};const obj=(n,x)=>{offsets[n]=pos;add(n+' 0 obj\n');add(x);add('\nendobj\n')};const stream=(n,d,b)=>{offsets[n]=pos;add(n+' 0 obj\n<< '+d+' /Length '+b.length+' >>\nstream\n');add(b);add('\nendstream\nendobj\n')};
 add('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 pages.forEach((p,i)=>{const n=3+i*3,land=p.w>p.h,W=land?841.89:595.35,H=land?595.35:841.89,s=Math.min(W/p.w,H/p.h),pw=p.w*s,ph=p.h*s;obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /XObject << /Im0 '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>');stream(n+1,'/Type /XObject /Subtype /Image /Width '+p.w+' /Height '+p.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',p.bytes);stream(n+2,'',enc.encode('q '+pw+' 0 0 '+ph+' '+((W-pw)/2)+' '+((H-ph)/2)+' cm /Im0 Do Q'))});
 const xref=pos;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(chunks,{type:'application/pdf'});
 }
 async function exportPDF(f,values,check={draft:true}){await assertHandUnlocked(guard().userId,day,flightId);if(Object.keys(quickRaw).length)throw Error('Còn PCS/KG nhập dở. Hoàn tất hoặc bỏ phần nhập dở trước khi xuất PDF.');
 const exportUser=guard().userId,exportFlight=flightSnapshot();const wasComplete=!!completedAt;const fileDay=day,fileFlight=flightId,fileDoc=docId;let pdfRequested=false,revisionSaved=false;const timingStart=performance.now();busy=true;try{msg('Đang tạo PDF trên máy…');
 const paperRoot=$('v300Page')?.querySelector('.er389-editor .er371-paper-wrap');
 if(!paperRoot)throw Error('Mở đúng biểu mẫu trước khi xuất PDF.');
 const blob=await createFormPDF(f,values,paperRoot);
 guard();if(day!==fileDay||flightId!==fileFlight||docId!==fileDoc)throw Error('Hồ sơ đã thay đổi. Xuất lại PDF.');await save({exported:true,formCheck:{schema:'smart-form-check-v1',scope:check.scope||'ALL',status:check.draft?'DRAFT':check.issues?.length?'EXPORTED_WITH_WARNINGS':'CHECKED',issues:(check.issues||[]).map(({code,level,keys})=>({code,level,keys})),reason:check.reason||'',at:new Date().toISOString()},deferRender:check.returnToFlights===true});revisionSaved=true;busy=true;if(ctx()?.userId!==exportUser||day!==fileDay||flightId!==fileFlight||docId!==fileDoc||formId!==f.id)throw Error('Hồ sơ đã thay đổi sau khi lưu.');const filename=f.code+'_'+(f.id==='bbbt'&&values.bbbtSerial?values.bbbtSerial:fileDay+'_'+fileFlight.replace(/[^a-z0-9_-]/gi,'_'))+'_V'+rev+(check.draft?'_NHAP':check.issues?.length?'_CANH_BAO':wasComplete?'_HOAN_TAT':'_CHECKED')+'.pdf';deliverPDF(blob,filename);pdfRequested=true;const pdfSeconds=((performance.now()-timingStart)/1000).toFixed(1);msg(check.draft?'Đã tạo PDF NHÁP trên máy · không gửi FDS.':check.issues?.length?'Đã tạo PDF có cảnh báo trên máy.':'Đã kiểm tra và tạo PDF trên máy.');if(check.draft||!check.checked)return;if(!['fsags421','fsags423'].includes(f.id)){msg('Đã tạo PDF trên máy. Không tự gửi vào CR: chưa xác nhận loại chứng từ FDS cho mẫu này.');return}try{msg('PDF đã tạo ('+pdfSeconds+' giây) · đang kiểm tra hàng đợi FDS…');const note=await queueFdsPDF(blob,filename,smartFdsFlight(exportFlight,check.scope),exportUser,fileDoc,f.code);if(note&&ctx()?.userId===exportUser)msg(note+' · Tạo PDF: '+pdfSeconds+' giây')}catch(e){msg('Đã tạo PDF. Chưa xử lý FDS: '+e.message,true)}}finally{try{if(pdfRequested&&check.returnToFlights)await returnAfterPDF(exportUser,fileDay,fileFlight,fileDoc,f.id);else if(revisionSaved&&check.returnToFlights&&!pdfRequested&&ctx()?.userId===exportUser&&docId===fileDoc)render()}catch(e){msg('PDF đã tạo và lưu. Chưa chuyển được về danh sách: '+e.message,true)}finally{busy=false}}
 }
 
 // Arithmetic parser: no eval, no network, precedence and percentages.
 function calcValue(raw){const src=String(raw).replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/\s/g,'');if(!src||src.length>160)throw Error('Biểu thức không hợp lệ');let i=0;
 function atom(){let sign=1;while(src[i]==='+'||src[i]==='-'){if(src[i++]==='-')sign=-sign}let v;if(src[i]==='('){i++;v=expr();if(src[i++]!==')')throw Error('Thiếu dấu ngoặc')}else{const m=/^(?:\d+(?:\.\d*)?|\.\d+)/.exec(src.slice(i));if(!m)throw Error('Thiếu số');i+=m[0].length;v=Number(m[0])}while(src[i]==='%'){i++;v/=100}return sign*v}
 function product(){let v=atom();while(src[i]==='*'||src[i]==='/'){const op=src[i++],b=atom();v=op==='*'?v*b:v/b}return v}
 function expr(){let v=product();while(src[i]==='+'||src[i]==='-'){const op=src[i++],b=product();v=op==='+'?v+b:v-b}return v}
 const v=expr();if(i!==src.length||!Number.isFinite(v))throw Error('Phép tính không hợp lệ');return Number(v.toPrecision(12))}
 let calcExpr='';
 function openMiniCalculator(editor){let existing=editor.querySelector('.er397-calc');if(existing){existing.remove();return}const panel=el('aside',null,'er397-calc');panel.setAttribute('aria-label','Máy tính bỏ túi');editor.append(panel);const bar=el('div',null,'er397-calc-grip');bar.append(el('span','Máy tính'));button('×',()=>panel.remove(),bar).setAttribute('aria-label','Đóng máy tính');panel.append(bar);const screen=el('div',null,'er397-calc-screen'),expr=el('div',''),result=el('div','');screen.append(expr,result);panel.append(screen);const keys=el('div',null,'er397-calc-keys');panel.append(keys);
 const show=()=>{expr.textContent=calcExpr||'0';try{const v=String(calcValue(calcExpr));result.textContent=v!==calcExpr?'= '+v:''}catch{result.textContent=''}};const push=k=>{if(k==='C')calcExpr='';else if(k==='⌫')calcExpr=calcExpr.slice(0,-1);else if(k==='='){try{calcExpr=String(calcValue(calcExpr))}catch{result.textContent='Lỗi';return}}else if(calcExpr.length<160)calcExpr+=k;show()};for(const k of ['C','⌫','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','=']){const b=button(k,()=>push(k),keys);if(k==='0')b.classList.add('er397-calc-zero');if(/[÷×−+=]/.test(k))b.classList.add('er397-calc-op')}
 const copy=button('Sao chép kết quả',async()=>{const v=String(calcValue(calcExpr));if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(v);else{const input=el('textarea');input.value=v;panel.append(input);input.select();const ok=document.execCommand('copy');input.remove();if(!ok)throw Error('Không sao chép được kết quả.')}result.textContent='Đã sao chép: '+v},panel);copy.classList.add('er397-calc-copy');
 let drag=null;bar.onpointerdown=e=>{if(e.target.closest('button'))return;const r=panel.getBoundingClientRect();drag={x:e.clientX-r.left,y:e.clientY-r.top};bar.setPointerCapture(e.pointerId)};bar.onpointermove=e=>{if(!drag)return;panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-drag.x))+'px';panel.style.top=Math.max(0,Math.min(innerHeight-panel.offsetHeight,e.clientY-drag.y))+'px';panel.style.bottom='auto';panel.style.right='auto'};bar.onpointerup=bar.onpointercancel=()=>{drag=null};show()
 }
 function createManualFlight(){if(busy||document.querySelector('.er399-manual[open]'))return;const c=guard(),d=day;if(!discard())return;const dlg=el('dialog',null,'er371-dialog er399-manual');document.body.append(dlg);dlg.append(el('h2','TẠO BIỂU MẪU THỦ CÔNG'),el('p','Ngày '+d+' · Chỉ lưu EREPORT trên thiết bị này.'));const grid=el('div',null,'er399-manual-grid');dlg.append(grid);const controls={};for(const [k,label] of [['arrival','Chuyến đến'],['departure','Chuyến đi'],['arrival_route','Chặng đến'],['departure_route','Chặng đi'],['aircraft_reg','A/C Reg'],['aircraft_type','A/C Type'],['sta_min','STA'],['std_min','STD'],['bay','Vị trí đỗ']]){const n=bindUppercase(input('text',''));n.autocomplete='off';n.maxLength=40;if(k.endsWith('_min')){n.inputMode='numeric';n.placeholder='HHMM'}else if(k.includes('route'))n.placeholder='HAN-CXR';controls[k]=field(grid,label,n)}const selected=field(dlg,'Biểu mẫu',select(FORMS.filter(f=>permittedForm(f.id)).map(f=>[f.id,f.code]),formId)),status=el('small','');dlg.append(status);const actions=row(dlg);button('Hủy',()=>dlg.close(),actions);button('TẠO & MỞ BIỂU MẪU',async()=>{try{if(!validDay(d)||day!==d||guard().userId!==c.userId)throw Error('Ngày hoặc phiên đã thay đổi.');const v=Object.fromEntries(Object.entries(controls).map(([k,n])=>[k,n.value.trim().toUpperCase()]));if(!v.arrival&&!v.departure)throw Error('Nhập ít nhất một số hiệu chuyến bay.');for(const k of ['arrival','departure'])if(v[k]&&!/^[A-Z0-9][A-Z0-9-]{1,15}$/.test(v[k]))throw Error('Số hiệu chuyến không hợp lệ.');for(const k of ['sta_min','std_min']){if(!v[k]){v[k]=null;continue}const m=/^([01][0-9]|2[0-3]):?([0-5][0-9])$/.exec(v[k]);if(!m)throw Error('STA/STD nhập đúng HHMM (0000–2359).');v[k]=Number(m[1])*60+Number(m[2])}const f={id:'manual-'+crypto.randomUUID(),service_date:d,manual:true,...v};await draftWrites;flights.push(f);flightSource='manual';dlg.close();await switchFormOrFlight(f.id,selected.value,{direct:true});msg('Đã tạo chuyến thủ công trên thiết bị.')}catch(e){status.textContent=e.message}},actions);dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal()}

 // Preserve the actual scrolling container (fullscreen editor), zoom and nested quick-entry state.
 function editorViewKey(){return JSON.stringify([owner,day,flightId,formId,docId])}
 const rosterEditorViews=new Map();
 function rememberEditorView(){const h=$('v300Page'),v=h&&captureEditorView(h);if(v){rosterEditorViews.set(v.key,{...v,ancestors:[],quickOpen:false});while(rosterEditorViews.size>20)rosterEditorViews.delete(rosterEditorViews.keys().next().value)}}
 function captureEditorView(host){
  const editor=host.querySelector('.er389-editor'),paper=editor?.querySelector('.er371-paper-wrap'),quick=editor?.querySelector('.er392-sheet');
  if(!editor||editor.dataset.viewKey!==editorViewKey())return null;
  const ancestors=[];for(let n=host;n&&n!==document.body&&n!==document.documentElement;n=n.parentElement)ancestors.push({node:n,top:n.scrollTop,left:n.scrollLeft});
  return {key:editor.dataset.viewKey,expanded:editor.classList.contains('er389-fullscreen')&&!root.matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)').matches,top:editor.scrollTop,left:editor.scrollLeft,paperTop:paper?.scrollTop||0,paperLeft:paper?.scrollLeft||0,zoom:paper?.dataset.zoom||'100',x:root.scrollX,y:root.scrollY,ancestors,quickTop:quick?.querySelector('.er392-scroll')?.scrollTop||0,quickOpen:!!quick?.open,rosterOpen:!!editor.querySelector('.er526-roster-ref')?.open}
 }
 function restoreEditorView(host,v){
  if(!v||v.key!==editorViewKey())return;const editor=host.querySelector('.er389-editor');if(!editor||editor.dataset.viewKey!==v.key)return;
  const paper=editor.querySelector('.er371-paper-wrap');if(paper){paper.scrollTop=v.paperTop;paper.scrollLeft=v.paperLeft}
  if(v.expanded===(editor.classList.contains('er389-fullscreen')&&!root.matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)').matches)){editor.scrollTop=v.top;editor.scrollLeft=v.left;for(const p of v.ancestors){if(p.node.isConnected){p.node.scrollTop=p.top;p.node.scrollLeft=p.left}}if(!v.expanded)root.scrollTo(v.x,v.y)}
  const quick=editor.querySelector('.er392-sheet');if(quick?.open&&v.quickOpen){const list=quick.querySelector('.er392-scroll');if(list)list.scrollTop=v.quickTop}
 }

 const HANDOVER_SCHEMA='sags-ereport-handover-v1',HANDOVER_BUCKET='ereport-handover',HANDOVER_LIMIT=50*1024*1024;
 const handLock=(uid,d,f)=>localKey('handover-lock',uid,d,f);
 let handViewLock=null,handViewSelection=null;
 const handViewing=()=>!!handViewLock&&handViewLock.day===day&&handViewLock.flight===flightId;
 const handClaim=(uid,id)=>localKey('handover-claim',uid,id);
 const handImported=(uid,id)=>localKey('handover-imported',uid,id);
 const handUuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
 const handDb=()=>{const c=guard();if(standalone||!c.db)throw Error('Mở EREPORT từ MANAGER trực tuyến để giao ca QR. Nhập liệu vẫn offline.');return c};
 const handName=(d,f,k,r)=>'EREPORT_'+d.replaceAll('-','')+'_'+String(f).replace(/[^a-z0-9_-]/gi,'_').slice(0,90)+'_'+(FORMS.find(x=>x.id===k)?.code||k).replace(/[^a-z0-9._-]/gi,'_')+'_REV'+String(r).padStart(2,'0')+'.json';
 async function handRpc(c,id,action,digest=null,claim=null){if(ctx()?.userId!==c.userId)throw Error('Phiên đã thay đổi.');const q=await c.db.rpc('manager_ereport_handover_action',{p_id:id,p_action:action,p_digest:digest,p_claim:claim});if(q.error)throw Error(q.error.message);return q.data}
 async function handDelete(c,id){try{if(ctx()?.userId!==c.userId)return false;const r=await c.db.storage.from(HANDOVER_BUCKET).remove([id+'.json']);return !r.error}catch{return false}}
 async function handCreateLock(uid,d,f,lock){const db=await localDB();try{await new Promise((ok,no)=>{const t=db.transaction('records','readwrite'),st=t.objectStore('records'),key=handLock(uid,d,f),q=st.get(key);let reason;q.onsuccess=()=>{if(q.result){reason=Error('Đã có giao dịch giao ca cho chuyến này.');t.abort();return}st.put(lock,key)};t.oncomplete=ok;t.onabort=t.onerror=()=>no(reason||t.error||Error('Chưa khóa được hồ sơ.'))})}finally{db.close()}}
 async function assertHandUnlocked(uid,d,f){if(await localRecord(handLock(uid,d,f)))throw Error('Hồ sơ đã khóa giao ca. Mở trạng thái giao ca để kiểm tra.')}
 async function handFlightRecords(uid,d,f,onlyForm=null){return (await localHistory(uid)).filter(([k,v])=>v!=null&&k[2]===d&&k[3]===f&&['docs','working'].includes(k[0])&&(!onlyForm||k[4]===onlyForm))}
 function archiveDownload(file){const url=URL.createObjectURL(file),a=el('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
 async function currentArchive(uid,d,f,k,r){const records=await handFlightRecords(uid,d,f,k),data={schema:BACKUP_SCHEMA,owner_uid:uid,exported_at:new Date().toISOString(),reason:'EREPORT_FORM_REVISION',records};validateLocalBackup(data,uid);return new File([JSON.stringify(data)],handName(d,f,k,r),{type:'application/json'})}
 let lastArchive=null;
 async function archiveShare(useLast=false){const c=guard();await flushDraft();const last=useLast&&lastArchive?.uid===c.userId?lastArchive:null;if(useLast&&!last)throw Error('Chưa có hồ sơ để lưu trữ.');const file=last?await currentArchive(c.userId,last.d,last.f,last.k,last.r):await currentArchive(c.userId,day,flightId,formId,rev);const dlg=el('dialog',null,'er371-dialog er545-handover');document.body.append(dlg);dlg.append(el('h3','LƯU TRỮ DỮ LIỆU'),el('p',file.name),el('p','Chọn Zalo → Cloud của tôi / My Documents, xác nhận gửi. Chỉ chia sẻ dữ liệu nghiệp vụ khi được công ty cho phép.'));const status=el('p','');dlg.append(status);button('TẢI JSON',()=>{archiveDownload(file);status.textContent='Đã yêu cầu tải JSON. Kiểm tra thư mục tải xuống.'},dlg);const share=button('CHIA SẺ FILE',async()=>{try{if(!navigator.share||!navigator.canShare?.({files:[file]}))throw Error('Thiết bị không hỗ trợ chia sẻ file; tải JSON rồi gửi qua Zalo.');await navigator.share({files:[file]});status.textContent='Đã chuyển qua chia sẻ. Kiểm tra Zalo để xác nhận file đã gửi.'}catch(e){status.textContent=e.message}},dlg);share.disabled=!navigator.share||!navigator.canShare?.({files:[file]});button('DỌN DỮ LIỆU BIỂU MẪU',()=>{dlg.close();return openCleanup()},dlg).classList.add('er560-archive-cleanup');button('Đóng',()=>dlg.close(),dlg);dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal()}
 const ONLINE_SYNC_LIMIT=16*1024*1024;
 const syncBaseKey=(uid,d,f,k)=>localKey('online-sync-base',uid,d,f,k);
 function sameSyncBase(current,base){
  return !!current&&!!base&&current.document_id===base.document_id&&current.at===base.at;
 }
 async function onlineSyncRPC(c,action,device,packet=null,payload=null){
  if(ctx()?.userId!==c.userId)throw Error('Phiên đã thay đổi.');
  const result=await c.db.rpc('manager_ereport_online_sync',{p_action:action,p_device:device,p_packet:packet,p_payload:payload});
  if(result.error)throw Error(result.error.message);
  if(ctx()?.userId!==c.userId)throw Error('Phiên đã thay đổi.');
  return result.data;
 }
 async function onlineSyncSend(c,device){
  await flushDraft(true);
  const key=[day,flightId,formId],id=docId;
  await assertHandUnlocked(c.userId,day,flightId);
  await queueLocalDraft(true);
  await flushDraft();
  if(pendingDraft||id!==docId||draftIdentity()!==localKey('working',c.userId,...key))throw Error('Hồ sơ đã thay đổi. Mở lại đồng bộ.');
  const [d,f,k]=key,snapshot=await localRecord(draftIdentity());
  const backup={schema:BACKUP_SCHEMA,owner_uid:c.userId,exported_at:new Date().toISOString(),records:[[['working',c.userId,d,f,k],snapshot]]};
  validateLocalBackup(backup,c.userId);
  const payload=JSON.stringify(backup);
  if(new Blob([payload]).size>ONLINE_SYNC_LIMIT)throw Error('Bản nháp vượt giới hạn 16 MB.');
  await onlineSyncRPC(c,'SEND',device,crypto.randomUUID(),payload);
  await localRecord(syncBaseKey(c.userId,d,f,k),{document_id:snapshot.document_id,at:snapshot.at});
 }
 async function onlineSyncStore(c,result){
  if(!handUuid(result?.id)||typeof result.payload!=='string'||new Blob([result.payload]).size>ONLINE_SYNC_LIMIT)throw Error('Gói đồng bộ không hợp lệ.');
  const records=validateLocalBackup(JSON.parse(result.payload),c.userId);
  if(records.length!==1)throw Error('Gói đồng bộ phải có một bản nháp.');
  const [key,incoming]=records[0],[kind,uid,d,f,k]=JSON.parse(key);
  if(kind!=='working'||!incoming.flight||!handUuid(incoming.document_id))throw Error('Thiếu bản nháp hoặc thông tin chuyến.');
  await draftWrites;
  if(ctx()?.userId!==uid)throw Error('Phiên đã thay đổi.');
  const baseKey=syncBaseKey(uid,d,f,k),receipt=localKey('online-sync-received',uid,d,f,k);
  const db=await localDB();
  try{return await new Promise((ok,no)=>{
   const tx=db.transaction('records','readwrite'),store=tx.objectStore('records');
   const keys=[key,baseKey,localKey('docs',uid,d,f,k),handLock(uid,d,f),purgeDocKey(uid,incoming.document_id),receipt];
   const values=[];let left=keys.length,failure,session;
   const abort=m=>{failure=Error(m);tx.abort()};
   const apply=()=>{
    const [current,base,history,lock,purged,received]=values;
    if(lock||purged)return abort('Hồ sơ đang khóa giao ca hoặc đã được dọn khỏi máy này.');
    if(received?.id===result.id){session=received.session;return}
    if(current&&!sameSyncBase(current,base)||!current&&history?.length)return abort('Máy này đã có dữ liệu chưa đồng bộ cho cùng biểu mẫu. Bản nháp trên máy vẫn được giữ.');
    const document_id=current?.document_id||incoming.document_id;
    const revision=current?.revision??0;
    const at=new Date().toISOString();
    session={day:d,flightId:f,formId:k,docId:document_id,revision,at};
    store.put({...incoming,document_id,revision,at,exported_at:null},key);
    store.put({document_id,at},baseKey);
    store.put({id:result.id,session},receipt);
    store.put(session,sessionKey(uid));
    lanMark(store,key);
   };
   keys.forEach((name,i)=>{const q=store.get(name);q.onsuccess=()=>{values[i]=q.result;if(--left===0)apply()}});
   tx.oncomplete=()=>ok(session);
   tx.onabort=tx.onerror=()=>no(failure||tx.error||Error('Chưa nhận được bản nháp.'));
  })}finally{db.close()}
 }
 function onlineSyncContext(){
  const c=guard();
  if(standalone||!c.db||navigator.onLine===false)throw Error('Mở MANAGER trực tuyến để đồng bộ.');
  const deviceKey='sags-ereport-online-device';
  let device=localStorage.getItem(deviceKey);
  if(!handUuid(device)){device=crypto.randomUUID();localStorage.setItem(deviceKey,device)}
  return {c,device};
 }
 function completeOptions(){
  if(!Object.values(fields).some(v=>v!==''&&v!=null))throw Error('Chưa có nội dung biểu mẫu.');
  const dlg=el('dialog',null,'er371-dialog');
  dlg.setAttribute('aria-label','Hoàn tất biểu mẫu');
  const status=el('p','');
  status.setAttribute('role','status');
  dlg.append(el('h3','HOÀN TẤT BIỂU MẪU'),status);
  const actions=row(dlg);
  button('HOÀN TẤT OFFLINE',async()=>{
   dlg.close();await save({complete:true});
  },actions);
  const online=button('HOÀN TẤT ONLINE (ĐỒNG BỘ PC)',async()=>{
   const {c,device}=onlineSyncContext();
   for(const b of actions.querySelectorAll('button'))b.disabled=true;
   status.textContent='Đang hoàn tất và gửi…';
   try{
    if(!completedAt)await save({complete:true,deferRender:true});
    busy=true;
    try{await onlineSyncSend(c,device)}
    catch(e){throw Error('Đã hoàn tất trên máy. Chưa gửi được: '+e.message)}
    status.textContent='Đã gửi. Trên thiết bị kia, bấm NHẬN ĐỒNG BỘ trong 5 phút.';
    online.hidden=true;
   }catch(e){status.textContent=e.message}
   finally{busy=false;for(const b of actions.querySelectorAll('button'))b.disabled=false}
  },actions);
  online.disabled=standalone||navigator.onLine===false;
  button('Đóng',()=>dlg.close(),actions);
  dlg.addEventListener('cancel',event=>{if(busy)event.preventDefault()});
  dlg.addEventListener('close',()=>dlg.remove(),{once:true});
  document.body.append(dlg);dlg.showModal();
 }
 async function receiveOnlineSync(c,device,expectedId=null){
  await flushDraft();
  const packet=await onlineSyncRPC(c,'GET',device,expectedId);
  if(!packet)throw Error('Chưa có bản đồng bộ từ máy khác, hoặc gói đã hết hạn.');
  if(expectedId&&packet.id!==expectedId)throw Error('Gói đồng bộ đã đổi. Chọn lại chuyến.');
  const session=await onlineSyncStore(c,packet);
  try{await onlineSyncRPC(c,'ACK',device,packet.id)}catch{}
  if(ctx()?.userId!==c.userId)throw Error('Phiên đã thay đổi.');
  day=session.day;flightId='';resetDoc();flightId=session.flightId;requireForm(session.formId);formId=session.formId;
  resumePending={docId:session.docId};mode='forms';expanded=true;
  await loadCachedFlights(false);
  msg('Đã nhận bản nháp và lưu trên máy.');
 }
 function showPendingOnlineSync(host,c){
  if(standalone||!c.db)return;
  const section=el('section',null,'er394-history');
  section.hidden=true;host.append(section);
  let shown='',inProgress=false;
  const current=()=>section.isConnected&&mode==='myflights'&&ctx()?.userId===c.userId;
  const refresh=async()=>{
   if(!current())return;
   try{
    if(inProgress||busy||document.hidden||navigator.onLine===false)return;
    const {device}=onlineSyncContext();
    const pending=await onlineSyncRPC(c,'PEEK',device);
    if(!current()||inProgress)return;
    const id=handUuid(pending?.id)?pending.id:'';
    if(shown===id)return;
    shown=id;section.replaceChildren();section.hidden=!id;
    if(!id)return;
    const card=el('article',null,'er394-flight er524-group');section.append(card);
    const flight=[pending.arrival,pending.departure].filter(Boolean).join(' / ')||pending.flight||'Biểu mẫu từ thiết bị khác';
    const code=FORMS.find(f=>f.id===pending.form)?.code;
    card.append(el('strong',flight),el('span',[pending.day,code,'Đã đồng bộ online'].filter(Boolean).join(' · ')));
    const receipt=button('NHẬN VÀ MỞ',async()=>{
     inProgress=true;busy=true;receipt.disabled=true;
     try{await receiveOnlineSync(c,device,id)}
     finally{inProgress=false;busy=false;receipt.disabled=false}
    },card);
    receipt.classList.add('er386-primary');
   }catch{}finally{if(current())setTimeout(refresh,15000)}
  };
  void refresh();
 }
 function openOnlineSync(){
  const {c,device}=onlineSyncContext();
  const dlg=el('dialog',null,'er371-dialog');
  dlg.setAttribute('aria-label','Nhận đồng bộ');
  const status=el('p','Mở E-REPORT cùng tài khoản trên thiết bị kia.');
  status.setAttribute('role','status');
  dlg.append(el('h3','NHẬN ĐỒNG BỘ'),status);
  const options=row(dlg);
  let sending=false;
  const run=async work=>{
   sending=true;busy=true;
   for(const b of options.querySelectorAll('button'))b.disabled=true;
   try{await work()}catch(e){status.textContent=e.message}
   finally{busy=false;sending=false;if(dlg.open){for(const b of options.querySelectorAll('button'))b.disabled=false}}
  };
  button('NHẬN BẢN NHÁP',()=>run(async()=>{
   await receiveOnlineSync(c,device);
   dlg.close();
  }),options);
  button('Đóng',()=>dlg.close(),options);
  dlg.addEventListener('cancel',event=>{if(sending)event.preventDefault()});
  dlg.addEventListener('close',()=>dlg.remove(),{once:true});
  document.body.append(dlg);dlg.showModal();
 }
 const handScripts=new Map();
 function handScript(name,check){if(check())return Promise.resolve();if(handScripts.has(name))return handScripts.get(name);const p=new Promise((ok,no)=>{const t=document.createElement('script');t.src=new URL(name,document.baseURI).href;t.onload=()=>check()?ok():no(Error('Không nạp được thư viện QR'));t.onerror=()=>no(Error('Không tải được thư viện QR. Dùng mã giao ca thủ công.'));document.head.append(t)});handScripts.set(name,p);p.catch(()=>handScripts.delete(name));return p}
 async function handQR(host,id){try{await handScript('vendor/ereport-qrcode.js',()=>typeof root.qrcode==='function');const qr=root.qrcode(0,'M');qr.addData('SAGS-EREPORT:'+id);qr.make();const n=qr.getModuleCount(),cv=el('canvas');cv.width=cv.height=(n+8)*6;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='#102738';for(let y=0;y<n;y++)for(let z=0;z<n;z++)if(qr.isDark(y,z))x.fillRect((z+4)*6,(y+4)*6,6,6);cv.className='er545-qr';cv.setAttribute('aria-label','Mã QR giao ca');host.replaceChildren(cv)}catch(e){host.replaceChildren(el('p',e.message))}}
 async function handShow(lock){const c=handDb(),dlg=el('dialog',null,'er371-dialog er545-handover');document.body.append(dlg);dlg.append(el('h3','QR GIAO CA'),el('p','Đóng cửa sổ để xem lại hồ sơ. Có thể mở lại đúng mã QR trong thời hạn 24 giờ; chỉ chuyển cho người có quyền EREPORT.'));const qr=el('div',null,'er545-qr-box'),code=el('code','SAGS-EREPORT:'+lock.id),status=el('p','Đang kiểm tra trạng thái…');dlg.append(qr,code,status);let state='',timer=null,checking=false,painted=false;
 const update=async()=>{if(checking||!dlg.open)return;checking=true;try{const r=await handRpc(c,lock.id,'STATUS');state=r.state;handViewStatus(lock,state);if(state!=='READY'){qr.replaceChildren();painted=false;}status.textContent=({UPLOADING:'Gói chưa tải xong. Có thể hủy để tạo lại.',READY:'Chờ ca nhận quét QR',CLAIMED:'Ca nhận đang tải hồ sơ',RECEIVED:'ĐÃ BÀN GIAO · ca nhận đã lưu dữ liệu',CANCELLED:'Đã hủy giao ca'})[state]||state;cancel.disabled=!['READY','UPLOADING','CANCELLED'].includes(state);if(handViewing()&&handViewLock.id===lock.id)handViewLock={...lock,state};if(state==='RECEIVED'){await localRecord(handLock(c.userId,lock.day,lock.flight),{...lock,state:'RECEIVED'});const deleted=await handDelete(c,lock.id);if(!deleted)status.textContent+=' · Chưa dọn được gói tạm; bấm kiểm tra lại.';else clearInterval(timer)}if(state==='CANCELLED'){await handDelete(c,lock.id);await localRecord(handLock(c.userId,lock.day,lock.flight),null);dlg.close();await handUnlockView(lock)}if(state==='READY'&&!painted){painted=true;void handQR(qr,lock.id)}}catch(e){status.textContent='Chưa xác nhận được trạng thái: '+e.message;cancel.disabled=true}finally{checking=false}};
 const actions=row(dlg);button('Kiểm tra trạng thái',update,actions);const cancel=button('Hủy bàn giao',async()=>{if(!confirm('Hủy bàn giao khi chưa có người nhận?'))return;await handRpc(c,lock.id,'CANCEL',lock.digest||null);await handDelete(c,lock.id);await localRecord(handLock(c.userId,lock.day,lock.flight),null);dlg.close();await handUnlockView(lock)},actions);cancel.disabled=true;button('Đóng',()=>dlg.close(),actions);dlg.addEventListener('close',()=>{clearInterval(timer);dlg.remove()},{once:true});dlg.showModal();void update();timer=setInterval(update,4000)}
 async function handStart(){const c=handDb(),d=day,f=flightId,k=formId;if(!f||!docId)throw Error('Mở hồ sơ cần bàn giao.');const prior=await localRecord(handLock(c.userId,d,f));if(prior)return handShow(prior);if(!confirm('Hoàn tất tạm thời toàn bộ hồ sơ chuyến này và khóa chỉnh sửa trên máy giao?'))return;await flushDraft(true);await queueLocalDraft(true);await flushDraft();if(pendingDraft)throw Error('Chưa lưu được bản nháp.');const id=crypto.randomUUID(),lock={id,day:d,flight:f,form:k,at:new Date().toISOString()};busy=true;let registered=false,locked=false;try{await handCreateLock(c.userId,d,f,lock);locked=true;const records=await handFlightRecords(c.userId,d,f);if(!records.length)throw Error('Không có hồ sơ để bàn giao.');const snapshot=flightSnapshot(),receipts=[];for(const [,v] of records)for(const x of Array.isArray(v)?v:[v])if(x?.document_id){const r=await localRecord(fdsReceiptKey(c.userId,x.document_id));if(r&&!receipts.some(y=>y.document_id===x.document_id))receipts.push({document_id:x.document_id,receipt:r})}const payload={schema:HANDOVER_SCHEMA,owner_uid:c.userId,id,day:d,flight:f,form:k,document_id:docId,exported_at:new Date().toISOString(),snapshot,records,fds_receipts:receipts};validateLocalBackup({schema:BACKUP_SCHEMA,owner_uid:c.userId,exported_at:payload.exported_at,records},c.userId);const raw=JSON.stringify(payload),blob=new Blob([raw],{type:'application/json'});if(blob.size>HANDOVER_LIMIT)throw Error('Gói giao ca vượt 50 MB.');const digest=await lanHash(raw);await localRecord(handLock(c.userId,d,f),{...lock,digest});registered=true;await handRpc(c,id,'CREATE',digest);const up=await c.db.storage.from(HANDOVER_BUCKET).upload(id+'.json',blob,{contentType:'application/json',upsert:false});if(up.error)throw Error(up.error.message);await handRpc(c,id,'READY');await localRecord(handLock(c.userId,d,f),{...lock,digest,state:'READY'});archiveDownload(new File([JSON.stringify({schema:BACKUP_SCHEMA,owner_uid:c.userId,exported_at:payload.exported_at,records})],handName(d,f,k,rev).replace('.json','_GIAO_CA.json'),{type:'application/json'}));msg('Đã tạo QR giao ca. Chờ ca nhận xác nhận.');}catch(e){if(locked&&!registered)await localRecord(handLock(c.userId,d,f),null);else if(registered){try{await handRpc(c,id,'CANCEL',(await localRecord(handLock(c.userId,d,f)))?.digest||null);await handDelete(c,id);await localRecord(handLock(c.userId,d,f),null)}catch{}}throw e}finally{busy=false;await openHandView(c.userId,d,f);render()}await handShow(await localRecord(handLock(c.userId,d,f))||lock)}
 function handNormalize(p,sender,uid,id){requireForm(p?.form);if(!p||p.schema!==HANDOVER_SCHEMA||p.owner_uid!==sender||p.id!==id||!validDay(p.day)||!p.snapshot||String(p.snapshot.id)!==p.flight||p.snapshot.service_date!==p.day||!FORMS.some(x=>x.id===p.form)||!Array.isArray(p.records)||!p.records.length||!handUuid(p.document_id))throw Error('Gói giao ca sai cấu trúc.');const valid=validateLocalBackup({schema:BACKUP_SCHEMA,owner_uid:sender,exported_at:p.exported_at,records:p.records},sender);let active=false;const records=valid.map(([key,v])=>{const k=JSON.parse(key);if(k[2]!==p.day||k[3]!==p.flight||!['docs','working'].includes(k[0]))throw Error('Gói có dữ liệu ngoài chuyến bàn giao.');if(k[4]===p.form&&(Array.isArray(v)?v.some(x=>x.document_id===p.document_id):v.document_id===p.document_id))active=true;k[1]=uid;return [JSON.stringify(k),k[0]==='docs'?v.map(x=>({...x,created_by:uid,handover_original_created_by:x.handover_original_created_by||x.created_by,handover_from:sender})): {...v,handover_from:sender}]});if(!active)throw Error('Không tìm thấy biểu mẫu tiếp tục.');return records}
 async function handImport(c,p,records,id){await draftWrites;const db=await localDB();try{await new Promise((ok,no)=>{const tx=db.transaction('records','readwrite'),st=tx.objectStore('records'),marker=handImported(c.userId,id);let reason;const fail=msg=>{reason=Error(msg);tx.abort()};const q=st.get(marker);q.onsuccess=()=>{if(q.result)return;const lock=st.get(handLock(c.userId,p.day,p.flight));lock.onsuccess=()=>{if(lock.result){fail('Máy này đã khóa hồ sơ cùng chuyến. Không ghi đè.');return}for(const [key,v] of records){const r=st.get(key);r.onsuccess=()=>{if(r.result!=null&&!lanSame(r.result,v)){fail('Máy nhận đã có hồ sơ khác của chuyến. Không ghi đè.');return}st.put(v,key);for(const doc of purgeDocIds(JSON.parse(key)[0],v))st.delete(purgeDocKey(c.userId,doc));lanMark(st,key)}}const fk=localKey('flights',c.userId,p.day),fl=st.get(fk);fl.onsuccess=()=>{const old=fl.result||{at:new Date().toISOString(),source:'roster',flights:[]};if(!old.flights.some(x=>String(x.id)===p.flight))st.put({...old,flights:[...old.flights,p.snapshot]},fk)};const session={day:p.day,flightId:p.flight,formId:p.form,docId:p.document_id,revision:0,at:new Date().toISOString()};st.put(session,sessionKey(c.userId));st.put({sender:p.owner_uid,session,at:new Date().toISOString(),fds_receipts:p.fds_receipts||[]},marker);for(const [,v] of records)for(const x of Array.isArray(v)?v:[v])if(x?.document_id)st.put({from:p.owner_uid,note:(p.fds_receipts||[]).find(y=>y.document_id===x.document_id)?.receipt?.note||'Chưa xác nhận trạng thái FDS của ca trước'},localKey('handover-fds-review',c.userId,x.document_id))}};tx.oncomplete=ok;tx.onabort=tx.onerror=()=>no(reason||tx.error||Error('Chưa lưu được gói giao ca trên máy nhận.'))})}finally{db.close()}}
 async function handResume(c,session,dlg){if(ctx()?.userId!==c.userId)throw Error('Phiên đã thay đổi.');day=session.day;flightId='';resetDoc();flightId=session.flightId;requireForm(session.formId);formId=session.formId;resumePending={docId:session.docId};mode='forms';expanded=true;await loadCachedFlights(false);dlg.close();msg('ĐÃ NHẬN GIAO CA · kiểm tra FDS thực tế trước khi upload lại.')}
 async function handReceive(raw,dlg,status){const c=handDb(),id=String(raw).trim().replace(/^SAGS-EREPORT:/i,'');if(!handUuid(id))throw Error('QR giao ca không hợp lệ.');await flushDraft();busy=true;let claim=await localRecord(handClaim(c.userId,id)),saved=false;try{if(!claim){claim={key:crypto.randomUUID()};await localRecord(handClaim(c.userId,id),claim)}const existing=await localRecord(handImported(c.userId,id));if(existing&&claim.digest){await handRpc(c,id,'RECEIVED',claim.digest,claim.key);await handDelete(c,id);await handResume(c,existing.session,dlg);return}const h=await handRpc(c,id,'CLAIM',null,claim.key);claim.digest=h.digest;await localRecord(handClaim(c.userId,id),claim);const r=await c.db.storage.from(HANDOVER_BUCKET).download(id+'.json');if(r.error)throw Error(r.error.message);if(r.data.size>HANDOVER_LIMIT)throw Error('Gói giao ca vượt giới hạn.');const rawText=await r.data.text();if(await lanHash(rawText)!==h.digest)throw Error('Gói giao ca lỗi checksum.');const p=JSON.parse(rawText),records=handNormalize(p,h.sender,c.userId,id);if(ctx()?.userId!==c.userId)throw Error('Phiên đã thay đổi.');await handImport(c,p,records,id);saved=true;await handRpc(c,id,'RECEIVED',h.digest,claim.key);await handDelete(c,id);await handResume(c,{day:p.day,flightId:p.flight,formId:p.form,docId:p.document_id},dlg);}catch(e){if(!saved&&!(await localRecord(handImported(c.userId,id)))&&claim?.key){try{await handRpc(c,id,'RELEASE',null,claim.key)}catch{}}throw e}finally{busy=false}}
 function handScanner(){handDb();const dlg=el('dialog',null,'er371-dialog er545-handover');document.body.append(dlg);dlg.append(el('h3','NHẬN GIAO CA'),el('p','Đưa QR vào camera hoặc dán mã giao ca.'));const video=el('video');video.autoplay=true;video.playsInline=true;video.muted=true;dlg.append(video);const code=field(dlg,'Mã giao ca',input('text','')),status=el('p','');dlg.append(status);let stream=null,stopped=false,processing=false;const stop=()=>{stopped=true;stream?.getTracks().forEach(t=>t.stop());video.srcObject=null};const accept=async raw=>{if(processing)return;processing=true;stop();status.textContent='Đang nhận và kiểm tra hồ sơ…';try{await handReceive(raw,dlg,status)}catch(e){status.textContent=e.message;processing=false}};button('NHẬN HỒ SƠ',()=>accept(code.value),dlg);button('Đóng',()=>{if(!busy)dlg.close()},dlg);dlg.addEventListener('cancel',e=>{if(busy)e.preventDefault()});dlg.addEventListener('close',()=>{stop();dlg.remove()},{once:true});dlg.showModal();void(async()=>{try{await handScript('vendor/ereport-jsqr.js',()=>typeof root.jsQR==='function');if(stopped)return;stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(stopped){stream.getTracks().forEach(t=>t.stop());return}video.srcObject=stream;const cv=el('canvas'),x=cv.getContext('2d',{willReadFrequently:true});const scan=()=>{if(stopped||!dlg.open)return;if(video.videoWidth){const w=Math.min(video.videoWidth,640);cv.width=w;cv.height=Math.round(video.videoHeight*w/video.videoWidth);x.drawImage(video,0,0,cv.width,cv.height);const img=x.getImageData(0,0,cv.width,cv.height),r=root.jsQR(img.data,img.width,img.height,{inversionAttempts:'dontInvert'});if(r?.data?.startsWith('SAGS-EREPORT:')){code.value=r.data;void accept(r.data);return}}setTimeout(scan,180)};scan()}catch(e){status.textContent='Không mở được camera. Dán mã giao ca để nhận.'}})()}

 // A handover lock protects writes, not the local document viewer. Never seed or repair a locked form.
 async function openHandView(uid,d,f){
  const lock=f?await localRecord(handLock(uid,d,f)):null;if(ctx()?.userId!==uid||day!==d||flightId!==f)return false;
  if(!lock){handViewLock=null;handViewSelection=null;return false}
  handViewLock=lock;dirty=false;quickOpen=false;moreOpen=false;activePopup=null;return true
 }
 function handViewStatus(lock,state){
  const labels={READY:'CHỜ NHẬN · CHỈ ĐỌC',CLAIMED:'ĐANG NHẬN · CHỈ ĐỌC',RECEIVED:'ĐÃ BÀN GIAO · CHỈ ĐỌC',UPLOADING:'ĐANG CHUẨN BỊ · CHỈ ĐỌC'};
  for(const n of document.querySelectorAll('.er555-hand-state'))if(n.dataset.handoverId===lock.id)n.textContent=labels[state]||'ĐÃ KHÓA BÀN GIAO · CHỈ ĐỌC';
 }
 async function handUnlockView(lock){
  if(day===lock.day&&flightId===lock.flight&&formsActive()){const target=handViewSelection?.form||lock.form||formId;handViewLock=null;handViewSelection=null;dirty=false;await switchFormOrFlight(lock.flight,target,{direct:true})}
  else render()
 }
 async function renderHandViewer(editor,uid,lock){
  const records=await handFlightRecords(uid,lock.day,lock.flight);
  if(!editor.isConnected||ctx()?.userId!==uid)return;
  const grouped=new Map();
  for(const [k,v] of records){if(!FORMS.some(f=>f.id===k[4]))continue;const group=grouped.get(k[4])||{rows:[],working:null};if(k[0]==='working')group.working=v;else if(Array.isArray(v))group.rows=v.slice().sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))||b.revision-a.revision);grouped.set(k[4],group)}
  const available=FORMS.filter(f=>{const g=grouped.get(f.id);return g&&(g.working||g.rows.length)});
  editor.replaceChildren();editor.classList.add('er555-hand-view');editor.dataset.handoverId=lock.id;
  const banner=el('section',null,'er555-hand-banner'),snapshot=flights.find(f=>f.id===lock.flight)||[...grouped.values()].map(g=>g.working?.flight||g.rows[0]?.payload?.flight).find(Boolean)||{};
  const title=el('strong',[snapshot.arrival,snapshot.departure].filter(Boolean).join(' / ')||lock.flight);
  const state=el('small','','er555-hand-state');state.dataset.handoverId=lock.id;state.setAttribute('role','status');banner.append(title,state,el('p','Vẫn xem được hồ sơ đã lưu. Chỉ khóa chỉnh sửa để tránh hai máy ghi cùng lúc.'));editor.append(banner);handViewStatus(lock,lock.state);
  const actions=row(editor);actions.classList.add('er555-hand-actions');
  const qr=actionIcon(button('XEM LẠI QR / TRẠNG THÁI',()=>handShow(handViewLock||lock),actions),'qr');if(standalone){qr.disabled=true;qr.title='Mở MANAGER trực tuyến để xem QR và kiểm tra trạng thái'}
  const fullscreen=actionIcon(button(expanded?'THU NHỎ':'TOÀN MÀN',()=>{expanded=!expanded;editor.classList.toggle('er389-fullscreen',expanded);fullscreen.replaceChildren(document.createTextNode(expanded?'THU NHỎ':'TOÀN MÀN'));actionIcon(fullscreen,expanded?'collapse':'expand')},actions),expanded?'collapse':'expand');
  button('VỀ DANH SÁCH',async()=>{await localRecord(sessionKey(uid),null);resetDoc();flightId='';docs=[];render()},actions);
  if(!available.length){editor.append(el('p','Không tìm thấy bản biểu mẫu đã lưu trên máy. Không tạo bản mới khi chuyến đang khóa.'));return}
  const nav=row(editor);nav.classList.add('er386-forms','er555-hand-forms');
  const preferred=handViewSelection?.id===lock.id?handViewSelection.form:formId;
  let active=available.some(f=>f.id===preferred)?preferred:available.some(f=>f.id===lock.form)?lock.form:available[0].id;
  const labels={fsags421:'42.1',fsags423:'42.3',fsags551:'55.1',fsags54:'54',fsags94:'94',tvj_gof_035:'TVJ',bbbt:'BBBT'},tabs=new Map();
  const tools=row(editor);tools.classList.add('er386-paper-tools','er540-paper-tools','er555-hand-tools');
  const revSelect=field(tools,'Hồ sơ đã lưu',select([], ''));revSelect.id='er555Revision';
  const exportButton=actionIcon(button('XUẤT PDF',async()=>{
   if(guard().userId!==uid||!editor.isConnected)throw Error('Hồ sơ đang xem đã thay đổi.');
   const option=options.find(o=>o.key===revSelect.value),form=FORMS.find(f=>f.id===active);
   if(!option||!form)throw Error('Chọn bản biểu mẫu để xuất PDF.');
   const selected=revSelect.value,selectedForm=active;
   exportButton.disabled=true;revSelect.disabled=true;
   try{
    msg('Đang tạo PDF từ bản đang xem…');
    const blob=await createFormPDF(form,option.values,paperHost);
    if(guard().userId!==uid||!editor.isConnected||revSelect.value!==selected||active!==selectedForm)throw Error('Bản đang xem đã thay đổi. Xuất lại PDF.');
    const name=[form.code,lock.day,lock.flight,option.revision?'V'+option.revision:'TU_LUU','CHI_DOC'].join('_').replace(/[^a-z0-9_.-]/gi,'_')+'.pdf';
    deliverPDF(blob,name);
    msg('Đã tạo PDF từ bản đang xem.');
   }finally{exportButton.disabled=false;revSelect.disabled=false}
  },tools),'pdf');
  exportButton.classList.add('er386-primary');
  const zoom=field(tools,'Phóng to mẫu',input('range','100'));zoom.min='100';zoom.max='220';zoom.step='20';zoom.value='100';
  const paperHost=el('div',null,'er555-hand-paper');editor.append(paperHost);
  let options=[];
  const drawPaper=()=>{const option=options.find(o=>o.key===revSelect.value)||options[0];if(!option)return;handViewSelection={id:lock.id,form:active,revision:option.key};const form=FORMS.find(f=>f.id===active),view=paper(form,option.values,false);view.setAttribute('aria-label',form.code+' · Chỉ đọc');paperHost.replaceChildren(view);bindPaperZoom(zoom,view)};
  const choose=(id)=>{active=id;for(const [k,b] of tabs)b.setAttribute('aria-pressed',String(k===active));const group=grouped.get(id);options=[];if(group.working)options.push({key:'working',label:'Bản tự lưu · '+new Date(group.working.at).toLocaleString('vi-VN'),values:group.working.fields||{}});for(const r of group.rows)options.push({key:r.document_id+'|'+r.revision,revision:r.revision,label:'Lần '+r.revision+' · '+(r.payload?.completed_at?'HOÀN TẤT':'NHÁP')+' · '+new Date(r.created_at).toLocaleString('vi-VN'),values:r.payload?.fields||{}});const selected=handViewSelection?.id===lock.id&&handViewSelection.form===id?handViewSelection.revision:'';revSelect.replaceChildren(...options.map(o=>{const e=el('option',o.label);e.value=o.key;return e}));revSelect.value=options.some(o=>o.key===selected)?selected:options[0].key;drawPaper()};
  for(const f of available){const b=button(labels[f.id]||f.code,()=>choose(f.id),nav);b.dataset.handForm=f.id;b.title=f.code;tabs.set(f.id,b)}
  // Keep form tabs above the zoom / revision controls.
  editor.insertBefore(nav,tools);revSelect.onchange=drawPaper;choose(active)
 }
 async function handEditorGate(editor,uid,d,f){editor.inert=true;try{const lock=await localRecord(handLock(uid,d,f));if(!editor.isConnected)return;if(lock){await openHandView(uid,d,f);if(!editor.isConnected)return;await renderHandViewer(editor,uid,lock)}else if(handViewing()){handViewLock=null;handViewSelection=null;await switchFormOrFlight(f,formId,{direct:true})}}catch(e){editor.replaceChildren(el('p','Chưa kiểm tra được khóa giao ca: '+e.message))}finally{editor.inert=false}}

 // V5.63: Desktop layout moves existing controls, never copies their handlers or data.
 let er560Cleanup=null,er587RosterCleanup=null;
 function er560DesktopControls(editor,toolbar,moreActions,moreButton,storagePanel,storageTools,completeBar,completeButton,direct,calcButton,transferButton,receiveButton,toggleFull){
  const mq=root.matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)'),mobileMq=root.matchMedia('(max-width:767px)'),moves=[],originalToolbar=[...toolbar.children],morePanel=moreActions.closest('dialog'),info=editor.querySelector('.er386-current'),saveLine=editor.querySelector('.er500-save-line');
  const move=(node,desktop,mobile)=>{if(!node)return;const anchor=document.createComment('er560 original position');node.before(anchor);moves.push({node,desktop,mobile,anchor})};
  const hand=el('dialog',null,'er371-dialog er560-hand-menu');hand.id='er560HandMenu';hand.setAttribute('aria-label','Giao ca');hand.append(el('h3','GIAO CA'));const actions=row(hand);actions.classList.add('er518-actions');const close=()=>{if(hand.open)hand.close()};
  button('Đóng',close,hand).setAttribute('aria-label','Đóng giao ca');editor.append(hand);
  const handButton=actionIcon(button('GIAO CA',()=>hand.showModal(),toolbar),'qr');handButton.classList.add('er560-desktop-only');handButton.setAttribute('aria-controls',hand.id);handButton.setAttribute('aria-haspopup','dialog');handButton.setAttribute('aria-expanded','false');hand.addEventListener('close',()=>handButton.setAttribute('aria-expanded','false'));hand.addEventListener('click',()=>{if(hand.open)handButton.setAttribute('aria-expanded','true')});
  for(const b of [transferButton,receiveButton])b.addEventListener('click',close,{capture:true});
  const header=el('div',null,'er586-mobile-header'),line=el('div',null,'er586-header-line');header.append(line);
  const goBack=button('← ROSTER',async()=>{if(busy)return;await flushDraft(true);if(!editor.isConnected)return;rememberEditorView();expanded=false;rosterListOpen=true;quickOpen=false;moreOpen=false;render();root.scrollTo(0,0)},line);goBack.setAttribute('aria-label','VỀ ROSTER');
  line.append(el('strong',form()?.code||'EREPORT','er586-heading'));
  const restoreTools=button('Hiện công cụ',()=>{editor.classList.remove('er586-zen');restoreTools.hidden=true},line);restoreTools.hidden=true;restoreTools.classList.add('er586-restore');
  editor.prepend(header);
  const zen=button('TOÀN MÀN HÌNH',()=>{if(morePanel.open)morePanel.close();editor.classList.add('er586-zen');restoreTools.hidden=false},moreActions);zen.classList.add('er586-zen-action');
  const mobileOnly=el('div',null,'er586-hidden-actions');editor.append(mobileOnly);
  const storageButton=toolbar.querySelector('[data-er-action="save"]');
  const utilities=el('details',null,'er587-utilities');utilities.append(el('summary','Tiện ích'));const paperTools=editor.querySelector('.er540-paper-tools'),rosterRef=editor.querySelector('.er526-roster-ref');editor.insertBefore(utilities,editor.querySelector('.er371-paper-wrap'));move(paperTools,null,utilities);move(rosterRef,null,utilities);
  move(calcButton,moreActions,moreActions);move(toggleFull,moreActions,mobileOnly);move(direct,direct?.getAttribute('aria-label')==='Quay lại biểu mẫu trước'?null:moreActions,moreActions);
  move(completeButton,toolbar,toolbar);move(moreButton,toolbar,toolbar);move(transferButton,actions,moreActions);move(receiveButton,actions,moreActions);move(storageTools,storagePanel,null);move(storageButton,null,moreActions);move(info,null,header);move(saveLine,null,info);
  for(const b of [direct,calcButton,storageButton,completeButton,transferButton,receiveButton])if(b)b.addEventListener('click',()=>{if(editor.classList.contains('er586-mobile-active')&&morePanel.open)morePanel.close()},{capture:true});
  completeButton.classList.add('er560-complete-action');actionIcon(completeButton,'complete');
  const apply=()=>{if(!toolbar.isConnected)return;const pc=mq.matches,mobile=mobileMq.matches;utilities.hidden=!mobile;if(!mobile)utilities.open=false;
   if(!pc){close();handButton.remove()}else if(!handButton.isConnected)toolbar.append(handButton);
   for(const {node,anchor} of moves)if(anchor.isConnected)anchor.after(node);
   for(const n of originalToolbar)if(n.parentElement===toolbar)toolbar.append(n);
   for(const {node,desktop,mobile:small} of moves){const target=pc?desktop:mobile?small:null;if(target)target.append(node)}
   editor.classList.toggle('er560-pc-active',pc);editor.classList.toggle('er586-mobile-active',mobile);if(!mobile){editor.classList.remove('er586-zen');restoreTools.hidden=true}
   if(pc){const side=editor.parentElement?.querySelector(':scope>.er386-forms');if(side)er560FormStatus(side,owner,day,flightId);const primary=[toolbar.querySelector('[data-er-action="quick"]'),toolbar.querySelector('[data-er-action="marks"]'),toolbar.querySelector('[data-er-action="signature"]'),completeButton,toolbar.querySelector('[data-er-action="pdf"]'),storageButton,handButton,moreButton];for(const n of primary)if(n)toolbar.append(n)}
   if(mobile){for(const name of ['quick','marks','signature','complete','pdf','more']){const n=toolbar.querySelector('[data-er-action="'+name+'"]');if(n)toolbar.append(n)}}
  };
  const responsive=()=>{if(toolbar.isConnected)apply()};mq.addEventListener('change',responsive);mobileMq.addEventListener('change',responsive);apply();er560Cleanup=()=>{mq.removeEventListener('change',responsive);mobileMq.removeEventListener('change',responsive);close()};
 }
 function er560FormStatus(bar,uid,d,f){
  const mq=root.matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)');
  if(!mq.matches||!f)return;
  for(const b of bar.querySelectorAll('button[data-form]')){
   if(b.querySelector('.er560-form-status'))continue;const code=b.dataset.form,tag=el('small','Đang đọc…','er560-form-status');tag.setAttribute('aria-hidden','true');b.append(tag);
   Promise.all([localRecord(localKey('docs',uid,d,f,code)),localRecord(localKey('working',uid,d,f,code))]).then(([saved,working])=>{if(!tag.isConnected||owner!==uid||day!==d||flightId!==f)return;const latest=Array.isArray(saved)?saved.slice().sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||''))||b.revision-a.revision)[0]:null;tag.textContent=working?.fields&&!working?.completed_at?'BẢN NHÁP':latest?.payload?.completed_at||working?.completed_at?'HOÀN TẤT':latest||working?'BẢN NHÁP':'CHƯA LƯU'}).catch(()=>{if(tag.isConnected)tag.textContent='CHƯA XÁC MINH'});
  }
 }
 async function changeOperationDay(next,alreadyLeft=false){
  if(busy||!validDay(next))return false;
  if(next===day)return true;
  if(!alreadyLeft&&!discard())return false;
  await flushDraft();await localRecord(sessionKey(owner),null);serial++;day=next;flightId='';flights=[];docs=[];showAllRoster=false;rosterQuery='';rosterListOpen=false;resumePending=null;resetDoc();flightSource='roster';mode='forms';render();
  try{await loadCachedFlights(true)}catch(e){msg(e.message,true)}return true
 }
 const ERP_FORM_ORDER=['fsags421','fsags423','fsags551','fsags54','fsags94','tvj_gof_035','bbbt'];
 const ERP_FORM_LABEL={fsags421:'42.1',fsags423:'42.3',fsags551:'55.1',fsags54:'54',fsags94:'94',tvj_gof_035:'TVJ',bbbt:'BBBT'};
 function rosterProgress(records){
  const entries=new Map();for(const [k,v] of records){if(!v||!permittedForm(k[4])||!ERP_FORM_ORDER.includes(k[4]))continue;const key=localKey(k[2],k[3],k[4]),e=entries.get(key)||{day:k[2],id:k[3],formCode:k[4]};if(k[0]==='docs'&&Array.isArray(v))e.latest=v.slice().sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||''))||b.revision-a.revision)[0];else if(k[0]==='working')e.working=v;entries.set(key,e)}
  for(const [key,e] of entries){const w=e.working,l=e.latest,working=w&&(!l||w.document_id===l.document_id&&w.revision===l.revision);if(!working&&!l){entries.delete(key);continue}
   e.snapshot=working?w.flight:l?.payload?.flight;e.values=working?w.fields:l?.payload?.fields;e.at=working?w.at:l?.created_at||'';e.completed=!!(working?w.completed_at:l?.payload?.completed_at);e.exported=!!(working?w.exported_at:l?.payload?.exported_at);e.status=e.exported?'pdf':e.completed?'done':'draft';
  }return entries
 }
 function rosterCardTime(f){return [rosterPlannedMinutes(f.sta_min,true)||'—',rosterPlannedMinutes(f.std_min,true)||'—'].join(' – ')}
 function rosterSortRank(f,entries,d,now,today){
  const own=ERP_FORM_ORDER.map(k=>entries.get(localKey(d,f.id,k))).filter(Boolean);if(own.some(e=>e.status==='draft'))return [0,0];
  const sta=f.sta_min??f.std_min??9999,std=f.std_min??f.sta_min??9999;
  if(d===today&&sta<=now&&std>=now)return [1,sta];
  if(d>=today&&(d!==today||sta>=now))return [2,sta];
  return [own.length?4:3,sta];
 }
 function openRosterBatch(f,d,existing){
  const c=guard(),uid=c.userId,dlg=el('dialog',null,'er371-dialog er20-batch-dialog');document.body.append(dlg);
  dlg.append(el('h3','PDF GỘP · '+[f.arrival,f.departure].filter(Boolean).join(' / ')),el('small',d+' · Bản tham khảo từ hồ sơ trên máy, không gửi FDS, không đổi trạng thái biểu mẫu.'));
  const choices=el('div',null,'er20-batch-choices');dlg.append(choices);const picked=new Map();
  for(const e of existing){const box=input('checkbox','');box.checked=true;picked.set(e.formCode,box);field(choices,ERP_FORM_LABEL[e.formCode]+' · '+(e.status==='pdf'?'Đã xuất PDF':e.status==='done'?'Hoàn tất':'Bản nháp'),box)}
  const status=el('p','');status.setAttribute('role','status');dlg.append(status);const actions=row(dlg);
  const close=button('ĐÓNG',()=>dlg.close(),actions);
  const run=button('XUẤT PDF GỘP',async()=>{
   const keys=ERP_FORM_ORDER.filter(k=>picked.get(k)?.checked);if(!keys.length){status.textContent='Chọn ít nhất một biểu mẫu.';return}
   if(guard().userId!==uid)throw Error('Phiên đã thay đổi.');run.disabled=close.disabled=true;busy=true;status.textContent='Đang dựng PDF…';
   const holder=el('div',null,'er386 er20-export-holder');holder.style.cssText='position:fixed;left:-10000px;top:0;width:930px;visibility:hidden;pointer-events:none';document.body.append(holder);
   try{await draftWrites;await assertHandUnlocked(uid,d,f.id);const fresh=rosterProgress(await rosterRecords(uid,[d])),pages=[];
    for(const k of keys){if(guard().userId!==uid)throw Error('Phiên đã thay đổi.');const e=fresh.get(localKey(d,f.id,k)),def=FORMS.find(x=>x.id===k);if(!e?.values||!def)throw Error('Không còn hồ sơ '+ERP_FORM_LABEL[k]);if(e.working?.fields===e.values&&Object.keys(e.working.quick_raw||{}).length)throw Error(ERP_FORM_LABEL[k]+' còn ô nhập dở. Mở lại trước khi xuất.');if(k==='bbbt'&&!e.values.bbbtSerial)throw Error('BBBT chưa có SERI. Mở mẫu để cấp SERI.');
     status.textContent='Đang dựng '+ERP_FORM_LABEL[k]+'…';const wrap=paper(def,e.values,false);holder.append(wrap);const defs=visiblePages(def,e.values),sheets=[...wrap.querySelectorAll('.er371-paper')];
     try{for(let i=0;i<defs.length;i++){const canvas=await rasterVisiblePage(sheets[i],defs[i]);const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Không mã hóa được trang PDF.')),'image/jpeg',.98));pages.push({w:defs[i].width,h:defs[i].height,bytes:new Uint8Array(await blob.arrayBuffer())});canvas.width=0;canvas.height=0}}finally{wrap.remove()}
    }
    if(!pages.length||guard().userId!==uid)throw Error('Không có trang PDF hợp lệ.');const filename='ERP_'+d.replaceAll('-','')+'_'+[f.arrival,f.departure].filter(Boolean).join('_').replace(/[^A-Z0-9_-]/gi,'_')+'_PDF_GOP_THAM_KHAO.pdf';dlg.close();deliverPDF(pdfFromPages(pages),filename);msg('Đã tạo PDF gộp tham khảo · '+keys.length+' mẫu · '+pages.length+' trang.')
   }catch(e){status.textContent=e.message||String(e)}finally{holder.remove();busy=false;run.disabled=close.disabled=false}
  },actions);
  dlg.addEventListener('cancel',e=>{if(busy)e.preventDefault()});dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal()
 }
 function renderRosterCards(host,flights0,account,labelFlight,fsel){
  const c=guard(),uid=c.userId,d=day,prefix=rosterAccountPrefix(account);let all=flights0.filter(f=>f.roster_only||f.manual||f.id===flightId);
  const controls=el('div',null,'er20-list-control');host.append(controls);const search=input('search',rosterQuery);search.id='er386FlightSearch';search.placeholder='Tìm số chuyến / đăng bạ / bãi / chặng';search.setAttribute('aria-label','Tìm chuyến bay');controls.append(search);
  const scope=button('',()=>{showAllRoster=!showAllRoster;rosterQuery='';search.value='';limit=30;draw()},controls);scope.hidden=!prefix;scope.classList.add('er583-roster-toggle','er20-scope');
  let reveal=false;const revealBtn=button('',()=>{reveal=!reveal;limit=30;draw()},host);revealBtn.classList.add('er22-reveal');
  const state=el('small','','er528-roster-status');host.append(state);
  const resume=el('div',null,'er20-resume');host.append(resume);
  const list=el('div',null,'er20-roster-list');host.append(list);
  const carry=el('div',null,'er20-carry');host.append(carry);
  let entries=new Map(),loaded=false,failed=false,limit=30;
  const mine=()=>all.filter(f=>!f.roster_only||rosterPersonalMatch(f,account)||f.id===flightId);
  const match=(f,q)=>[labelFlight(f),f.arrival_route,f.departure_route].join(' ').toUpperCase().replace(/[^A-Z0-9]/g,'').includes(q);
  const present=()=>host.isConnected&&owner===uid&&day===d&&formsActive();
  const open=async(f,k)=>{if(!present()||busy)return;await switchFormOrFlight(f.id,k,{direct:true})};
  const resumeEntry=e=>{if(e.day===d&&all.some(f=>f.id===e.id))return open(all.find(f=>f.id===e.id),e.formCode);return openWorkedForm(e,uid,'forms')};
  const card=(f,when=d)=>{
   const n=el('article',null,'er20-flight-card');n.dataset.flightId=f.id;n.dataset.serviceDay=when;
   const head=el('div',null,'er20-flight-head');n.append(head);const name=el('strong',[f.arrival,f.departure].filter(Boolean).join(' / ')||f.id);head.append(name,el('span',rosterCardTime(f),'er20-flight-time'));
   const meta=el('small',[f.aircraft_reg||'AC REG —',f.aircraft_type,f.bay!=null&&f.bay!==''?'Bãi '+f.bay:'',f.manual?'Thủ công':null].filter(Boolean).join(' · '),'er20-flight-meta');n.append(meta);
   const eta=f.arrival&&rosterEstimatedClock(f.eta)||f.arrival&&rosterEstimatedClock(f.roster_plan?.eta);
   if(eta||f.chocked)n.append(el('strong',[eta?'ETA '+eta:'',f.chocked?'Đã chèn / rút chèn':''].filter(Boolean).join(' · '),'er22-eta'));
   const assignment=rosterLabel(f),assigned=['cor','ld','ls'].some(k=>String(f.roster_names?.[k]??'').trim());if(assignment||f.roster_only)n.append(el('small',[assignment,f.roster_only&&!assigned?'Chưa phân công':''].filter(Boolean).join(' · '),'er20-flight-roles'));
   const buttons=el('div',null,'er20-card-forms');n.append(buttons);const existing=[];
   for(const k of ERP_FORM_ORDER){if(!permittedForm(k))continue;const e=entries.get(localKey(when,f.id,k)),b=button(ERP_FORM_LABEL[k],()=>when===d?open(f,k):e?resumeEntry(e):null,buttons);b.dataset.cardForm=k;b.dataset.status=e?.status||(loaded?'empty':'unknown');const status=e?.status==='pdf'?'PDF':e?.status==='done'?'Xong':e?.status==='draft'?'Nháp':loaded?'—':'…';b.append(el('small',status));b.setAttribute('aria-label',ERP_FORM_LABEL[k]+' · '+name.textContent+' · '+(status==='—'?'Chưa làm':status));if(when!==d&&!e)b.disabled=true;if(e)existing.push(e)}
   if(existing.length>1){const multi=button('PDF GỘP',()=>openRosterBatch(f,when,existing),n);multi.classList.add('er20-batch');multi.setAttribute('aria-label','PDF GỘP · '+name.textContent)}
   return n
  };
  function draw(){
   if(!present())return;const q=rosterQuery.toUpperCase().replace(/[^A-Z0-9]/g,'');const hasDuty=all.some(f=>f.roster_only&&['cor','ld','ls'].some(k=>String(f.roster_names?.[k]??'').trim()));scope.hidden=!prefix||!hasDuty;const showAll=showAllRoster||!prefix||!hasDuty||!!q;
   scope.textContent=showAllRoster?'CHUYẾN CỦA TÔI':'TẤT CẢ CHUYẾN BAY';scope.setAttribute('aria-label',scope.textContent);scope.setAttribute('aria-pressed',String(showAllRoster));
   const candidates=showAll?all:mine(),closed=candidates.filter(f=>f.chocked===true);
   const rows=candidates.filter(f=>q?match(f,q):reveal||f.chocked!==true);
   revealBtn.hidden=!!q||!closed.length;revealBtn.textContent=reveal?'Ẩn chuyến đã chèn / rút chèn':'Xem '+closed.length+' chuyến đã chèn / rút chèn';revealBtn.setAttribute('aria-pressed',String(reveal));
   const nowParts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()),now=Number(nowParts.find(x=>x.type==='hour').value)*60+Number(nowParts.find(x=>x.type==='minute').value);
   const today=localDay(),ranks=new Map(rows.map(f=>[f.id,rosterSortRank(f,entries,d,now,today)]));rows.sort((a,b)=>{const ar=ranks.get(a.id),br=ranks.get(b.id);return ar[0]-br[0]||ar[1]-br[1]||String(a.id).localeCompare(String(b.id))});
   state.textContent=q?rows.length+' kết quả · tìm trong tất cả chuyến':(showAll?'Tất cả ':prefix+' · MY FLIGHT · ')+rows.length+'/'+all.length+' chuyến'+(failed?' · chưa đọc được tiến độ':'');
   fsel.replaceChildren();for(const [id,label] of [['','Chọn chuyến'],...rows.map(f=>[f.id,labelFlight(f)])]){const option=el('option',label);option.value=id;fsel.append(option)}if(flightId&&!rows.some(f=>f.id===flightId)){const f=all.find(f=>f.id===flightId);if(f){const o=el('option',labelFlight(f));o.value=f.id;fsel.append(o)}}fsel.value=flightId;
   list.replaceChildren();if(!rows.length&&!(!q&&closed.length&&!reveal))list.append(el('p',!all.length?'Chưa có ROSTER cho ngày này. Làm mới hoặc tạo thủ công trong THÊM.':q?'Không tìm thấy chuyến phù hợp.':'Chưa có chuyến được phân công. Tìm chuyến khác hoặc xem tất cả.','er20-empty'));
   for(const f of rows.slice(0,limit))list.append(card(f));
   if(rows.length>limit)button('Xem thêm '+Math.min(30,rows.length-limit)+' chuyến',()=>{limit+=30;draw()},list).classList.add('er20-load-more');
   resume.replaceChildren();carry.replaceChildren();
   if(loaded&&!q){
    const recent=[...entries.values()].filter(e=>e.status==='draft'&&e.snapshot&&(reveal||!(e.day===d?all.find(f=>f.id===e.id)||e.snapshot:e.snapshot).chocked)&&(e.day===d||d===localDay()&&e.day===prev())).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
    if(recent.length){const e=recent[0],f=e.snapshot;const b=button('▶ TIẾP TỤC · '+[f.arrival,f.departure].filter(Boolean).join(' / ')+' · '+ERP_FORM_LABEL[e.formCode],()=>resumeEntry(e),resume);b.classList.add('er20-continue');b.append(el('small',e.day===d?'Bản nháp gần nhất':e.day+' · bản nháp hôm qua'))}
    if(d===localDay()){const previous=new Map();for(const e of recent)if(e.day===prev())previous.set(e.id,e.snapshot);if(previous.size){const section=el('details',null,'er20-carry-details');section.append(el('summary','Bản nháp hôm qua · '+previous.size+' chuyến'));for(const f of previous.values())section.append(card(f,prev()));carry.append(section)}}
   }
  }
  search.oninput=()=>{rosterQuery=search.value;limit=30;draw()};draw();
  void Promise.all([rosterRecords(uid,d===localDay()?[d,prev()]:[d]),localRecord(localKey('flights',uid,d))]).then(([records,cached])=>{if(!present())return;entries=rosterProgress(records);loaded=true;
   // A roster may have refreshed while a draft was open. On return to the list,
   // read the latest cache without changing the existing draft or its selected flight.
   if(cached?.source==='roster'){
    const latest=new Map((cached.flights||[]).filter(f=>f?.roster_only||f?.manual).map(f=>[String(f.id),{...f,id:String(f.id)}]));
    for(const f of all)if((f.manual||f.id===flightId)&&!latest.has(f.id))latest.set(f.id,f);
    for(const e of entries.values())if(e.day===d&&e.snapshot&&String(e.snapshot.id)===e.id&&!latest.has(e.id))latest.set(e.id,{...e.snapshot,id:e.id});
    all=[...latest.values()];flights=all.slice()
   }
   draw()}).catch(()=>{if(present()){failed=true;draw()}});
  if(!standalone)scheduleRosterWarm(c)
 }
 function renderForms(host,viewState){
 const listMode=(!docId&&!handViewing())||rosterPending||rosterListOpen||!expanded;
 host.classList.add('er560-layout','er583-compact','er13-workspace','er20-workspace');host.classList.toggle('er13-selecting',listMode);host.classList.toggle('er20-landing',listMode);if(!standalone)root.SagsWorkspaceV300?.setEreportDay?.(day);
 const bar=row(host);bar.classList.add('er386-dates','er401-date-tools','er20-date-tools');
 const rosterHeading=el('div',null,'er20-date-heading');bar.append(rosterHeading);rosterHeading.append(el('strong','MY FLIGHT'));
 const dates=el('div',null,'er20-days');bar.append(dates);
 const d=input('date',day);d.setAttribute('aria-label','Ngày khai thác');d.title='Ngày khác';
 const setDay=async(next)=>{if(!await changeOperationDay(next))d.value=day};
 d.onchange=()=>setDay(d.value).catch(e=>{d.value=day;msg(e.message,true)});
 for(const [label,value] of [['HÔM NAY',localDay()],['NGÀY MAI',nextDay()]]){const x=button(label,()=>setDay(value),dates);x.setAttribute('aria-pressed',String(day===value))}
 dates.append(d);
 const reload=button('↻',async()=>{if(standalone){await loadCachedFlights();return}if(!discard())return;await flushDraft();if(docId&&expanded&&!rosterListOpen){const c=guard();await refreshRosterCache(c,day,true);msg('Đã cập nhật ROSTER trên máy; biểu mẫu đang làm không thay đổi.');return}await loadFlights()},rosterHeading);reload.setAttribute('aria-label','Làm mới ROSTER');reload.title='Làm mới ROSTER';reload.classList.add('er20-refresh');
 if(!listMode){const back=button('‹ DANH SÁCH CHUYẾN',async()=>{await flushDraft();rememberEditorView();expanded=false;rosterListOpen=true;render();root.scrollTo(0,0)},rosterHeading);back.classList.add('er20-back-list')}
 const ready=el('small','Đang kiểm tra tài nguyên offline…','er389-ready');bar.append(ready);if(root.caches)caches.open('sags-manager-ereport-offline-v5999').then(async c=>{const paths=['ereport-offline/index.html','v371-ereport-forms.js?v=3.99.1','v510-fds-targets.js?v=5.45','v371-ereport.js?v=5.99.9','manager-ereport.css?v=5.99.8','manager-mobile.css?v=4.1','manager-theme.css?v=5.82&r=5.98','manager-theme.js?v=5.65&r=5.98',...FORMS.flatMap(f=>f.pages.filter(p=>p!==ULD_PHOTO_PAGE).map(p=>p.image))];const assets=(await Promise.all(paths.map(p=>c.match(new URL(p,document.baseURI).href)))).every(Boolean),profile=await localRecord(localKey('offline-profile')),cached=await localRecord(localKey('flights',owner,day));ready.textContent=assets&&profile?.userId===owner&&profile.canEreport&&cached?'✓ SẴN SÀNG OFFLINE · dữ liệu trên máy':assets?'Dữ liệu lưu trên máy · đang chuẩn bị quyền mở lại offline':'Chưa tải đủ tài nguyên offline';}).catch(()=>{ready.textContent='Không kiểm tra được tài nguyên offline'});
 const durability=el('small','','er500-durability');durability.id='er500Durability';durability.textContent=storageDurable===true?'Bộ nhớ được bảo vệ chống tự dọn dẹp. Vẫn cần sao lưu JSON.':'Nên xuất JSON định kỳ để phòng mất dữ liệu thiết bị.';const storageTools=el('details',null,'er540-storage-tools');storageTools.append(el('summary','⋯ THÊM'),durability);storageTools.classList.add('er20-more');const rangeInfo=el('small','Đang kiểm tra dải SERI…');rangeInfo.id='er566RangeInfo';storageTools.append(rangeInfo);button('DỌN DỮ LIỆU BIỂU MẪU',openCleanup,storageTools);if(!standalone)button('CHO PHÉP MỞ LẠI OFFLINE',async()=>{offlineConsentDenied='';await autoPrepareOffline(guard(),day)},storageTools);void localRecord(bbbtRangeKey).then(p=>{rangeInfo.textContent=bbbtRangeLabel(p)}).catch(e=>{rangeInfo.textContent=e.message});if(!standalone)button('CẤP DẢI SERI CHO MÁY',async()=>{rangeInfo.textContent=bbbtRangeLabel(await requestBbbtRange(guard(),true)||await localRecord(bbbtRangeKey))},storageTools);actionIcon(button('Bảo vệ bộ nhớ',requestDurability,storageTools),'settings').classList.add('er500-storage');bar.append(storageTools);
 if(standalone)button('KẾT NỐI MANAGER',async()=>{if(navigator.onLine===false)throw Error('Chưa có Internet.');if(!discard())return;await flushDraft();location.assign(new URL('index.html',document.baseURI).href)},storageTools);
 if(!standalone){button('NHẬN ĐỒNG BỘ',openOnlineSync,storageTools);actionIcon(button('NHẬN BIỂU MẪU',handScanner,storageTools),'scan').classList.add('er545-receive')}
 const lastShare=button('LƯU TRỮ DỮ LIỆU',()=>archiveShare(true),storageTools);lastShare.id='er545LastArchive';lastShare.hidden=lastArchive?.uid!==guard().userId||!!flightId;
 button('TẠO BIỂU MẪU THỦ CÔNG',createManualFlight,storageTools);
 if(rosterWriteAllowed(guard(),standalone))button('ĐỔ ROSTER',importRoster,listMode?rosterHeading:storageTools).classList.add('er20-import-roster');
 const flightBlock=el('section',null,'er386-flight-block er20-flight-block');host.append(flightBlock);
 const labelFlight=f=>[f.arrival,f.departure,f.aircraft_reg,f.bay!=null&&f.bay!==''?'Bãi '+f.bay:'',f.manual?'THỦ CÔNG':!f.roster_only?'HỒ SƠ CŨ':'',f.roster_only?(rosterLabel(f)||'Chưa phân công'):''].filter(Boolean).join(' / ');
 const sorted=flights.filter(f=>f.roster_only||f.manual||f.id===flightId).slice().sort((a,b)=>(a.sta_min??a.std_min??9999)-(b.sta_min??b.std_min??9999)||String(a.departure||a.arrival).localeCompare(String(b.departure||b.arrival)));
 const account=guard().accountCode||'',roster=sorted.filter(f=>f.roster_only),mine=roster.filter(f=>rosterPersonalMatch(f,account)),allVisible=showAllRoster||!rosterAccountPrefix(account);
 const visible=rosterVisibleFlights(sorted,account,allVisible,flightId);
 // Keep the underlying selected-flight value for existing workspace integrations; cards are the primary control.
 const fsel=select([['','Chọn chuyến'],...visible.map(f=>[f.id,labelFlight(f)])],flightId);fsel.id='er371Flight';fsel.hidden=true;fsel.setAttribute('aria-hidden','true');flightBlock.append(fsel);
 if(listMode)renderRosterCards(flightBlock,sorted,account,labelFlight,fsel);
 else{const selected=flights.find(f=>f.id===flightId);flightBlock.append(el('strong',labelFlight(selected||{})));flightBlock.classList.add('er20-selected')}
 host.append(el('h3','CHỌN BIỂU MẪU','er409-form-heading'));const fbar=row(host);fbar.classList.add('er386-forms');
 for(const id of ERP_FORM_ORDER){if(!permittedForm(id))continue;const f=FORMS.find(x=>x.id===id);if(!f)continue;const b=button(ERP_FORM_LABEL[id],()=>switchFormOrFlight(flightId,id,{direct:true}),fbar);b.dataset.form=id;b.title=f.name||f.code;b.setAttribute('aria-pressed',String(!rosterPending&&formId===id));}
 if(!listMode)er560FormStatus(fbar,guard().userId,day,flightId);
 if(listMode)return;
 const selected=flights.find(f=>f.id===flightId);
 const editor=el('section',null,'er389-editor'+(expanded?' er389-fullscreen':''));editor.dataset.viewKey=editorViewKey();host.append(editor);host=editor;if(handViewing()){void handEditorGate(editor,guard().userId,day,flightId);return}
 const info=el('div',null,'er386-current');if(formId==='bbbt'){if(fields.bbbtSerial)info.append(el('strong','SERI: '+fields.bbbtSerial,'er399-serial'));else button('CẤP SERI BBBT',async()=>{await ensureBbbtSerial(true);render()},info);}info.append(el('strong',form()?.code||'','er587-duplicate-code'),el('span',labelFlight(selected||{}),'er587-flight-line'),el('small',(completedAt?'✓ ĐÃ HOÀN TẤT':'BẢN NHÁP')+(rev?' · Lần '+rev:'')+(exportedAt?' · ĐÃ XUẤT PDF':'')+(dirty?' · TỰ LƯU':'')));host.append(info);void localRecord(localKey('handover-fds-review',guard().userId,docId)).then(x=>{if(x&&info.isConnected)info.append(el('small','GIAO CA · FDS: '+x.note))}).catch(()=>{});renderRosterPlan(host,selected);if(viewState?.rosterOpen){const ref=host.querySelector('.er526-roster-ref');if(ref)ref.open=true}const savingLine=el('div',null,'er500-save-line');const saveLabel=el('span');saveLabel.id='er500SaveStatus';saveLabel.setAttribute('role','status');savingLine.append(saveLabel);button('Thử lưu lại',()=>flushDraft(true),savingLine).classList.add('er500-retry');host.append(savingLine);showSaveState();const morePanel=el('dialog',null,'er371-dialog er518-more er548-sheet');morePanel.id='er518More';morePanel.setAttribute('aria-label','Công cụ bổ sung');moreOpen=false;const menuHead=el('div',null,'er548-sheet-head');menuHead.append(el('h3','CÔNG CỤ BỔ SUNG'));morePanel.append(menuHead);const closeMore=()=>{moreOpen=false;if(morePanel.open)morePanel.close();moreButton.setAttribute('aria-expanded','false')};button('Đóng',closeMore,menuHead).setAttribute('aria-label','Đóng công cụ bổ sung');const moreActions=row(morePanel);moreActions.classList.add('er518-actions');void fdsSettings(morePanel).catch(e=>msg('Không mở được cài đặt FDS: '+e.message,true));const status=$('er371Msg');if(status){status.classList.add('er389-editor-status');host.append(status)}
 const toolbar=row(host);toolbar.classList.add('er389-toolbar','er399-field-tools','er518-toolbar','er545-tools','er553-tools','er554-tools');let direct=null;if(formId!=='bbbt'||fieldReturn){direct=actionIcon(button(formId==='bbbt'?'VỀ MẪU':'BBBT',toggleBbbt,toolbar),'bbbt');direct.classList.add('er399-bbbt-direct');direct.setAttribute('aria-label',formId==='bbbt'?'Quay lại biểu mẫu trước':'Mở BBBT trên chuyến hiện tại')}const qb=button('⚡ NHẬP NHANH',()=>{if(!legacyChecklist())openQuick()},toolbar);qb.classList.add('er386-primary');qb.textContent='NHẬP NHANH';actionIcon(qb,'quick');qb.setAttribute('aria-label','⚡ NHẬP NHANH');const calcButton=button('',()=>openMiniCalculator(editor),toolbar);calcButton.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="2.5" width="14" height="19" rx="2"/><rect x="8" y="6" width="8" height="3" rx=".5"/><path d="M8 13h1m3 0h1m3 0h.1M8 16h1m3 0h1m3 0h.1M8 19h1m3 0h1m3 0h.1"/></svg><span>Máy tính</span>';calcButton.classList.add('er397-calc-button','er-action-icon');calcButton.dataset.erAction='calc';calcButton.setAttribute('aria-label','Mở máy tính bỏ túi');calcButton.title='Máy tính bỏ túi';actionIcon(button('CHỮ KÍ',legacyTemplateMenu,toolbar),'signature').classList.add('er516-profile-btn');if(direct)toolbar.append(direct);button('DỌN DỮ LIỆU BIỂU MẪU',()=>{closeMore();return openCleanup()},moreActions).classList.add('er560-duplicate-cleanup');
 const storagePanel=el('dialog',null,'er371-dialog er548-sheet er553-storage');storagePanel.id='er553Storage';storagePanel.setAttribute('aria-label','Lưu trữ biểu mẫu');const storageHead=el('div',null,'er548-sheet-head');storageHead.append(el('h3','LƯU TRỮ BIỂU MẪU'));storagePanel.append(storageHead);const closeStorage=()=>{if(storagePanel.open)storagePanel.close();storageButton.setAttribute('aria-expanded','false')};button('Đóng',closeStorage,storageHead).setAttribute('aria-label','Đóng lưu trữ');const storageActions=row(storagePanel);storageActions.classList.add('er518-actions');actionIcon(button('LƯU NHÁP',()=>{closeStorage();return save()},storageActions),'save');actionIcon(button('LƯU DỮ LIỆU',()=>{closeStorage();return archiveShare()},storageActions),'download').setAttribute('aria-label','LƯU TRỮ DỮ LIỆU');actionIcon(button('KHÔI PHỤC',()=>{closeStorage();return showRecovery()},storageActions),'history').setAttribute('aria-label','Điểm khôi phục');const storageButton=actionIcon(button('LƯU TRỮ',()=>{if(storagePanel.open){closeStorage();return}storagePanel.showModal();storageButton.setAttribute('aria-expanded','true')},toolbar),'save');storageButton.setAttribute('aria-controls',storagePanel.id);storageButton.setAttribute('aria-haspopup','dialog');storageButton.setAttribute('aria-expanded','false');storagePanel.addEventListener('close',()=>storageButton.setAttribute('aria-expanded','false'));storagePanel.addEventListener('click',e=>{if(e.target===storagePanel){const r=storagePanel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeStorage()}});host.append(storagePanel);const completeBar=el('div',null,'er548-complete');const completeButton=button('HOÀN TẤT',completeOptions,completeBar);completeButton.classList.add('er386-primary');const pdfButton=actionIcon(button('XUẤT PDF',checkedExport,toolbar),'pdf');const toggleFull=actionIcon(button(expanded?'THU NHỎ':'TOÀN MÀN',()=>{moreOpen=false;expanded=!expanded;render()},toolbar),expanded?'collapse':'expand');
 const moreButton=button('⋯ THÊM',()=>{if(morePanel.open){closeMore();return}moreOpen=true;morePanel.showModal();morePanel.scrollTop=0;moreButton.setAttribute('aria-expanded','true')},toolbar);morePanel.addEventListener('close',()=>{moreOpen=false;moreButton.setAttribute('aria-expanded','false')});morePanel.addEventListener('click',e=>{if(e.target===morePanel){const r=morePanel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeMore()}});moreButton.textContent='THÊM';actionIcon(moreButton,'more');moreButton.setAttribute('aria-label','⋯ THÊM');moreButton.setAttribute('aria-controls',morePanel.id);moreButton.setAttribute('aria-expanded',String(moreOpen));const transferButton=actionIcon(button('CHUYỂN BIỂU MẪU',()=>handStart(),toolbar),'qr');transferButton.classList.add('er553-transfer');const receiveButton=actionIcon(button('NHẬN BIỂU MẪU',handScanner,toolbar),'scan');receiveButton.classList.add('er553-receive');if(standalone){for(const b of [transferButton,receiveButton]){b.disabled=true;b.title='Kết nối MANAGER trực tuyến để chuyển/nhận QR';}}moreButton.classList.add('er554-more');info.append(moreButton);host.append(morePanel);const versions=row(storagePanel);versions.classList.add('er386-actions','er401-revisions');
 const opts=docs.map(d=>[d.document_id+'|'+d.revision,'Lần '+d.revision+' · '+(d.payload?.completed_at?'HOÀN TẤT':'NHÁP')+(d.payload?.exported_at?' · PDF':'')+' · '+new Date(d.created_at).toLocaleString('vi-VN')+' · '+d.document_id.slice(0,8)]);
 const pick=field(versions,'Hồ sơ đã lưu',select([['','Chọn bản đã lưu'],...opts],docId+'|'+rev));pick.id='er371Revision';pick.onchange=()=>{if(busy){pick.value=docId+'|'+rev;return}const [id,r]=pick.value.split('|');if(id){closeStorage();void openDoc(id,+r).catch(e=>msg(e.message,true))}};
 button('Tạo nháp',async()=>{closeStorage();if(!discard())return;if(dirty||!rev)await save();const back=fieldReturn;resetDoc();fieldReturn=back;moreOpen=false;docId=crypto.randomUUID();seed();await prefillAccountName(back?.formId||'');await ensureBbbtSerial();queueLocalDraft();await draftWrites;expanded=true;render()},versions);
 if(!docId)return;
 const isTimeline=['fsags421','fsags423'].includes(formId);
 const baseGroups=QUICK_GROUPS[formId]||[];const groups=isTimeline?[{title:'MỐC GIỜ · ARR / DEP',kind:'timeline',keys:baseGroups.filter(g=>g.title.startsWith('MỐC GIỜ ·')).flatMap(g=>g.keys)},...baseGroups.filter(g=>!g.title.startsWith('MỐC GIỜ ·'))]:baseGroups;
 const defs=new Map(form().fields.map(d=>[d.key,d]));
 const quick=el('dialog',null,'er392-sheet');quick.setAttribute('aria-label','Nhập nhanh biểu mẫu');host.append(quick);
 const top=el('div',null,'er392-head');quick.append(top);top.append(el('div',null,'er392-handle'));const heading=el('h2','');top.append(heading);const hint=el('p','');top.append(hint);
 const columnHead=el('div',null,'er392-line er392-column-labels');columnHead.append(el('span',''),el('span','Start'),el('span','Finish'));top.append(columnHead);
 const list=el('div',null,'er390-group er392-scroll');quick.append(list);
 const foot=el('footer',null,'er392-foot');quick.append(foot);const feedback=el('small','', 'er392-feedback');feedback.setAttribute('role','status');foot.append(feedback);
 const finishQuick=async(commit)=>{if(list.querySelector('[aria-invalid="true"]')){feedback.textContent='Kiểm tra lại giá trị chưa hợp lệ.';const invalid=list.querySelector('[aria-invalid="true"]');const section=invalid.closest('details');if(section)section.open=true;invalid.focus();return}await flushDraft();const top=editor.scrollTop,left=editor.scrollLeft;quickOpen=false;quick.close();qb.focus({preventScroll:true});editor.scrollTop=top;editor.scrollLeft=left;if(commit)await save()};
 let lastTimeInput=null;
 const pad=el('div',null,'er23-pad');pad.hidden=true;quick.insertBefore(pad,foot);
 let replaceTime=true;
 function showTime(n){
  if(!n?.dataset.iosPad)return;
  pad.hidden=false;replaceTime=true;
  requestAnimationFrame(()=>{if(!quick.open||!n.isConnected)return;const a=n.getBoundingClientRect(),b=list.getBoundingClientRect();if(a.bottom>b.bottom-6||a.top<b.top+6)list.scrollTop+=a.top-b.top-(b.height-a.height)/2})
 }
 for(const key of ['1','2','3','4','5','6','7','8','9','Xóa','0','⌫']){
  const b=button(key,()=>{
   const n=lastTimeInput;if(!n?.dataset.iosPad||!n.isConnected)return;
   const digits=n.value.replace(/\D/g,'');
   n.value=key==='Xóa'?'':key==='⌫'?digits.slice(0,-1):((replaceTime?'':digits)+key).slice(0,4);
   n.dispatchEvent(new Event('input',{bubbles:true}));n.focus({preventScroll:true});replaceTime=false;
  },pad);b.addEventListener('pointerdown',e=>e.preventDefault());if(key==='⌫')b.setAttribute('aria-label','Xóa số cuối')
 }
 top.tabIndex=-1;top.autofocus=true;

 const timeInputs=()=>[...list.querySelectorAll('input[data-er549-time]')].filter(n=>!n.disabled&&(!n.readOnly||n.dataset.iosPad)&&!n.closest('details:not([open])'));
 const nextTimeButton=button('TIẾP →',()=>advanceTime(1),foot);nextTimeButton.classList.add('er549-next');nextTimeButton.hidden=true;nextTimeButton.addEventListener('pointerdown',e=>e.preventDefault());nextTimeButton.addEventListener('mousedown',e=>e.preventDefault());
 function syncTimeNext(n){const inputs=timeInputs();for(const [i,node] of inputs.entries())node.enterKeyHint=i===inputs.length-1?'done':'next';lastTimeInput=inputs.includes(n)?n:inputs[0]||null;nextTimeButton.hidden=!lastTimeInput;const last=lastTimeInput===inputs[inputs.length-1];nextTimeButton.textContent=last?'XONG GIỜ':'TIẾP →';nextTimeButton.setAttribute('aria-label',last?'Xong nhập giờ':'Tiếp ô giờ')}
 function advanceTime(dir=1,from=lastTimeInput){const inputs=timeInputs(),n=inputs.includes(from)?from:inputs[0];if(!n)return false;if(!n.er549Normalize()){feedback.textContent='Kiểm tra giờ không hợp lệ trước khi chuyển ô.';n.focus();return true}const target=inputs[inputs.indexOf(n)+dir];if(target){target.focus({preventScroll:true});if(target.dataset.iosPad){showTime(target);return true}target.select();target.scrollIntoView({block:'nearest',inline:'nearest'});return true}if(dir>0){void finishQuick(true).catch(e=>{feedback.textContent=e.message});return true}return true}
 function bindTimeNext(n,normalize){
  // Both mobile platforms use the same editable numeric keyboard path.
  n.readOnly=false;n.inputMode='numeric';
 n.dataset.er549Time='1';n.er549Normalize=normalize;n.addEventListener('focus',()=>{syncTimeNext(n);if(n.dataset.iosPad)showTime(n);else n.select()});n.addEventListener('keydown',e=>{if(e.isComposing||!['Tab','Enter'].includes(e.key))return;const dir=e.key==='Tab'&&e.shiftKey?-1:1;if(advanceTime(dir,n))e.preventDefault()})}
 button('Đóng',()=>finishQuick(false),foot);button('Xong',()=>finishQuick(true),foot).classList.add('er392-done');
 quick.addEventListener('cancel',e=>{e.preventDefault();void finishQuick(false)});quick.addEventListener('close',()=>{quickOpen=false});
 function openQuick(){if(quick.open)return;quickOpen=true;const previous=list.scrollTop;renderQuick();quick.showModal();list.scrollTop=previous}

 // Navigate data fields only, never toolbar or fill shortcuts. Open the next field's section as needed.
 list.addEventListener('keydown',e=>{
  const n=e.target;
  if(e.defaultPrevented||e.isComposing||!n.matches('input:not([type=file]):not([type=hidden]),textarea,select')||n.dataset.er549Time||n.readOnly||n.disabled)return;
  if(e.key!=='Tab'&&!(e.key==='Enter'&&n.tagName==='INPUT'))return;
  e.preventDefault();if(n.getAttribute('aria-invalid')==='true'){feedback.textContent='Kiểm tra lại giá trị chưa hợp lệ.';return}
  const inputs=[...list.querySelectorAll('input:not([type=file]):not([type=hidden]),textarea,select')].filter(x=>!x.disabled&&!x.readOnly&&!x.hidden&&!x.dataset.er549Time);
  const dir=e.key==='Tab'&&e.shiftKey?-1:1,target=inputs[inputs.indexOf(n)+dir];
  if(target){const details=target.closest('details');if(details)details.open=true;target.focus({preventScroll:true});if(target.tagName==='INPUT'||target.tagName==='TEXTAREA')target.select();target.scrollIntoView({block:'nearest',inline:'nearest'})}
  else if(dir>0)void finishQuick(true).catch(err=>{feedback.textContent=err.message});
 });
 const display=v=>v===true?'✓':v===false?'NIL':String(v??'');
 const update=(def,value)=>applyFormPatch({[def.key]:value});
 function renderTimeline(g){
 const grid=el('div',null,'er392-timeline');list.append(grid);
 const prefix=formId==='fsags421'?'f421_':'';let section='';const claimed=new Set();
 const now=()=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
 function cell(d,label){const wrap=el('div',null,'er392-time');if(!d)return wrap;claimed.add(d.key);const n=input('text',String(fields[d.key]??''));n.inputMode='numeric';n.autocomplete='off';n.placeholder='--:--';n.maxLength=5;n.setAttribute('aria-label',label);n.dataset.fieldKey=d.key;wrap.append(n);
 const normalize=()=>{const raw=n.value.trim();if(!raw||/^(NIL|N\/A|\/)$/i.test(raw)){update(d,raw);n.removeAttribute('aria-invalid');feedback.textContent='';return true}const m=/^([01]\d|2[0-3]):?([0-5]\d)$/.exec(raw);if(!m){n.setAttribute('aria-invalid','true');feedback.textContent='Giờ phải đúng HHMM (0000–2359).';return false}const value=m[1]+':'+m[2];n.value=value;update(d,value);n.removeAttribute('aria-invalid');feedback.textContent='';return true};
 bindTimeNext(n,normalize);n.oninput=()=>{const raw=n.value.trim().toUpperCase();if(/^(NIL|N\/A|\/)$/.test(raw)){n.value=raw;normalize();return}if(/^(N|NI|N\/)$/.test(raw)){n.value=raw;n.setAttribute('aria-invalid','true');return}const digits=n.value.replace(/\D/g,'').slice(0,4);n.value=digits.length>=3?digits.slice(0,2)+':'+digits.slice(2):digits;if(digits.length===4){normalize()}else if(!digits)normalize();else{n.setAttribute('aria-invalid','true');feedback.textContent=''}};n.onblur=normalize;
 const clock=button('⏱',()=>{n.value=now();normalize()},wrap);clock.setAttribute('aria-label','Giờ hiện tại · '+label);clock.title='Lấy giờ hiện tại';clock.addEventListener('click',()=>{if(n.dataset.iosPad){pad.hidden=true;syncTimeNext(n)}});clock.tabIndex=-1;return wrap}
 function line(group,label,start,finish){if(!start&&!finish)return;if(section!==group){section=group;grid.append(el('h3',section,'er392-section'))}const r=el('div',null,'er392-line');r.append(el('span',label,'er392-event'),cell(start,label+' · Start'),cell(finish,label+' · Finish'));grid.append(r)}
 for(const [group,key,label] of TIMELINE_ROWS.slice().sort((a,b)=>{const rank=k=>/^h\d+$/.test(k)?Number(k.slice(1)):100+TIMELINE_ROWS.findIndex(x=>x[1]===k);return rank(a[1])-rank(b[1])})){const start=defs.get(prefix+key+'Start')||defs.get(prefix+key);const finish=defs.get(prefix+key+'Finish');line(group,formId==='fsags421'&&key==='h15'?'15. Checkin closed':label,start,finish)}
 const closeout=el('div',null,'er395-closeout-row');for(const [i,label] of [[1,'The 1st'],[2,'The 2nd'],[3,'The 3rd']]){const d=defs.get(prefix+'boardTime'+i);if(!d)continue;const item=el('div',null,'er395-closeout-item');item.append(el('span',label,'er395-closeout-label'),cell(d,label));closeout.append(item)}if(closeout.childElementCount)grid.append(closeout);
 for(const k of g.keys){if(!claimed.has(k)){const d=defs.get(k);if(d?.type==='time')line('KHÁC',quickLabel(d),d,null)}}
 }
 const BBBT_CHIPS=[["Hư hỏng a – h",["bbbtBrokenHandle","bbbtMissingWheel","bbbtDented","bbbtWet","bbbtTorn","bbbtScratched","bbbtLeaking","bbbtDamageOther"],["a. Hỏng tay nắm / dây kéo","b. Mất bánh xe","c. Móp","d. Ướt","e. Rách","f. Trầy xước","g. Rò rỉ","h. Khác"]],["Nơi phát hiện",["bbbtFoundSorting","bbbtFoundParking","bbbtFoundOther"],["Khu vực phân loại","Sân đỗ","Khác"]],["Loại hàng",["bbbtBaggage","bbbtCargo","bbbtMail","bbbtULD"],["Hành lý","Hàng hóa","Bưu kiện","ULD"]],["Phát hiện khi",["bbbtFoundOffload","bbbtFoundLoading","bbbtFoundUnidentified","bbbtFoundWhileOther"],["Dỡ tải","Chất tải","Không xác định","Khác"]],["Xử lý ban đầu",["bbbtReportRep","bbbtTakePicture","bbbtTape","bbbtHandover","bbbtHandlingOther"],["Báo cáo đại diện hãng","Chụp ảnh gửi đại diện hãng","Cuốn băng keo","Bàn giao LnF / Kho hàng","Khác"]]];
 async function shrinkReportPhoto(file){if(!file.type.startsWith('image/')||file.size>30*1024*1024)throw Error('Chỉ nhận ảnh tối đa 30 MB.');const url=URL.createObjectURL(file),img=new Image();try{img.src=url;await img.decode();let scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));for(let i=0;i<8;i++){const c=el('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);const result=c.toDataURL('image/jpeg',.78);if(photoValue(result))return result;scale*=.72}throw Error('Ảnh vượt dung lượng lưu local.')}finally{URL.revokeObjectURL(url)}}
 function renderAttachedPhotos(area,keys,label,status,refresh,camera=false){
 const used=keys.filter(k=>photoValue(fields[k]));
 area.replaceChildren(el('strong',label+' ('+used.length+'/'+keys.length+')'));
 const identity=[owner,day,flightId,formId,docId].join('|');
 const verify=async()=>{
  const c=guard();if(identity!==[c.userId,day,flightId,formId,docId].join('|'))throw Error('Hồ sơ đã thay đổi.');
  await assertHandUnlocked(c.userId,day,flightId);
  if(identity!==[guard().userId,day,flightId,formId,docId].join('|'))throw Error('Hồ sơ đã thay đổi.');
 };
 const controls=row(area);controls.classList.add('er397-photo-actions');
 function picker(label,useCamera){
  const pick=input('file','');pick.accept='image/*';pick.multiple=!useCamera;pick.setAttribute('aria-label',label);
  if(useCamera)pick.setAttribute('capture','environment');pick.hidden=true;controls.append(pick);
  button(label,()=>pick.click(),controls).disabled=used.length>=keys.length;
  pick.onchange=async()=>{
   const files=[...pick.files];pick.value='';if(!files.length||busy)return;busy=true;
   try{
    const free=keys.filter(k=>!photoValue(fields[k]));
    if(files.length>free.length)throw Error('Còn '+free.length+' chỗ trống cho ảnh.');
    const loaded=[];for(const file of files)loaded.push(await shrinkReportPhoto(file));
    await verify();
    applyFormPatch(Object.fromEntries(loaded.map((value,i)=>[free[i],value])),true);
    refresh();
   }catch(e){status.textContent=e.message}finally{busy=false}
  };
 }
 if(camera&&root.matchMedia('(pointer:coarse)').matches)picker('Chụp mạc ULD',true);
 picker(camera?'Thêm ảnh mạc ULD':'Thêm ảnh minh chứng BBBT',false);
 const grid=el('div',null,'er397-photo-grid');area.append(grid);
 for(const key of used){
  const item=el('div',null,'er397-photo-item'),img=el('img');img.src=fields[key];img.alt=defs.get(key).label;item.append(img);
  button('×',async()=>{
   if(!confirm('Xóa ảnh này khỏi bản đang sửa?'))return;busy=true;
   try{await verify();applyFormPatch({[key]:''},true);refresh()}catch(e){status.textContent=e.message}finally{busy=false}
  },item).setAttribute('aria-label','Xóa '+defs.get(key).label);
  grid.append(item);
 }
 }
 function openUldPhotos(){
 const dialog=el('dialog',null,'er371-dialog er569-uld-photos');
 dialog.setAttribute('aria-label','Ảnh mạc ULD');document.body.append(dialog);
 const area=el('section',null,'er397-photo-area'),status=el('small');status.setAttribute('role','status');
 dialog.append(el('h3','Ảnh mạc ULD'),el('p','Ảnh lưu trên máy và xuất ở trang cuối PDF.'),area,status);
 let changed=false;
 const refresh=()=>{changed=true;status.textContent='';draw()};
 const draw=()=>renderAttachedPhotos(area,ULD_PHOTOS,'Ảnh mạc ULD',status,refresh,true);
 button('Xong',()=>dialog.close(),dialog);
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 dialog.addEventListener('close',()=>{dialog.remove();if(changed)render()},{once:true});
 draw();dialog.showModal();
 }
 function renderBbbtQuick(){quick.classList.add('er397-bbbt');columnHead.hidden=true;heading.textContent='Nhập nhanh BBBT';hint.textContent='Chạm chọn tình trạng thực tế. Dữ liệu tự lưu trên thiết bị.';
 const box=el('div',null,'er397-bbbt-body');list.append(box);if(fields.bbbtSerial)box.append(el('strong','SERI: '+fields.bbbtSerial,'er399-serial'));else box.append(el('small','Chưa có SERI · đóng nhập nhanh và bấm CẤP SERI BBBT.'));box.append(el('small','Flight No. '+(fields.bbbtFlight||'—')));const entries=[];
 function entry(parent,key,label,multi=false){const d=defs.get(key);if(!d)return;const n=multi?el('textarea'):input('text','');n.value=formDateDisplay(d,fields[key])??'';n.placeholder=label;n.setAttribute('aria-label',label);n.dataset.fieldKey=key;bindUppercase(n,d);parent.append(n);entries.push(n);n.oninput=()=>update(d,n.value);return n}
 for(let i=1;i<=3;i++){const r=el('div',null,'er397-bbbt-pair');box.append(r);entry(r,'bbbtPerson'+i,'Tên (dòng '+i+')');entry(r,'bbbtDuty'+i,'Chức vụ '+i)}
 entry(box,'bbbtDetail','Số BBBT / Chi tiết bất thường',true);const photos=el('section',null,'er397-photo-area');box.append(photos);renderAttachedPhotos(photos,BBBT_PHOTOS,'Ảnh minh chứng',feedback,()=>{quickOpen=true;render()});
 for(const [label,keys,names] of BBBT_CHIPS){const g=el('section',null,'er397-bbbt-group');g.append(el('strong',label));const row=el('div',null,'er397-chips');g.append(row);box.append(g);keys.forEach((k,i)=>{const d=defs.get(k),b=button(names[i],()=>{const v=fields[k]===true?'':true;update(d,v);b.setAttribute('aria-pressed',String(v===true));mark.textContent=v===true?'✓':''},row);b.classList.add('er397-chip');b.setAttribute('aria-label',names[i]);b.setAttribute('aria-pressed',String(fields[k]===true));b.replaceChildren();const mark=el('span',fields[k]===true?'✓':'','er397-chip-mark');b.append(mark,el('span',names[i]))})}
 const extra=el('details',null,'er397-extra');extra.append(el('summary','Thông tin khác / ghi chú / chữ ký'));box.append(extra);for(const [k,label] of [['bbbtFoundOtherText','Chi tiết nơi phát hiện khác'],['bbbtDamageOtherText','Chi tiết hư hỏng khác'],['bbbtFoundWhileOtherText','Chi tiết phát hiện khác'],['bbbtHandlingOtherText','Chi tiết xử lý khác'],['bbbtComment','Nhận xét'],['field45','Thông tin bổ sung'],['field47','Thông tin bổ sung 2']])entry(extra,k,label,true);
 const tm=entry(extra,'bbbtReportAt','Giờ lập biên bản (HHMM)');if(tm){tm.inputMode='numeric';tm.oninput=()=>{const raw=tm.value.trim();const m=/^([01]?[0-9]|2[0-3]):?([0-5][0-9])$/.exec(raw);if(!raw||m){update(defs.get('bbbtReportAt'),m?m[1].padStart(2,'0')+':'+m[2]:'');tm.removeAttribute('aria-invalid')}else tm.setAttribute('aria-invalid','true')};tm.onblur=()=>{if(tm.getAttribute('aria-invalid')!=='true')tm.value=fields.bbbtReportAt||''}}
 for(const k of ['bbbtSigAirline','bbbtSigAgent1','bbbtSigAgent2']){const d=defs.get(k);button((signatureValue(fields[k])?'Sửa chữ ký · ':'Ký · ')+d.label,()=>{quickOpen=false;quick.close();editField(d)},extra)}
 }
 function renderQuick(){
 pad.hidden=true;lastTimeInput=null;nextTimeButton.hidden=true;list.replaceChildren();feedback.textContent='';
 if(formId==='bbbt'){renderBbbtQuick();return}
 const code={fsags421:'42.1',fsags423:'42.3',fsags551:'55.1',fsags54:'54',fsags94:'94',tvj_gof_035:'TVJ'}[formId]||form().code;
 heading.textContent=(isTimeline?'Nhập nhanh giờ · ':'Nhập nhanh · ')+code;
 hint.textContent=isTimeline?'Nhập 4 số, ví dụ 0935. Bấm TIẾP để sang ô kế.':'Dữ liệu tự lưu trên thiết bị.';
 quick.classList.toggle('er393-timeline-mode',isTimeline);columnHead.hidden=!isTimeline;
 for(const [index,g] of groups.entries()){
 if(g.kind==='timeline'){renderTimeline(g);continue}
 const section=el('details',null,'er568-quick-section');section.open=!isTimeline&&index===0;
 section.append(el('summary',g.title));list.append(section);
 const body=el('div',null,'er390-fields '+(['time','check'].includes(g.kind)?'er390-rows':'er390-grid'));section.append(body);
 section.addEventListener('toggle',()=>{if(quick.open)syncTimeNext(lastTimeInput)});
 const drawField=(d,parent=body,label=quickLabel(d))=>{const item=el('div',null,'er390-item');parent.append(item);const v=fields[d.key];
 if(d.type==='signature'){item.append(el('strong',label));button(signatureValue(v)?'Đã ký · Sửa':'KÝ',()=>{quickOpen=false;quick.close();editField(d)},item);return}
 if(d.type==='checkbox'){
 const current=v===true||v==='OK'?'1':v===false?'NIL':v==='NA'?'N/A':String(v??'');
 const options=[['','—'],['1','✓'],['NIL','NIL'],['N/A','N/A'],['/','╱']];
 if(current&&!options.some(([value])=>value===current))options.push([current,current]);
 const n=select(options,current);field(item,label,n);
 n.onchange=()=>update(d,n.value==='1'?true:n.value==='NIL'?false:n.value);return
 }

 if(/TotalBags$/.test(d.key)){item.append(el('strong',label));const m=/^(\d+)\s*\/\s*(\d+)$/.exec(String(v??''));const pair=el('div',null,'er390-pair');item.append(pair);const pcs=field(pair,'PCS',input('text',quickRaw[d.key]?.pcs??m?.[1]??'')),kg=field(pair,'KG',input('text',quickRaw[d.key]?.kg??m?.[2]??''));pcs.inputMode=kg.inputMode='numeric';const hint=el('small','');item.append(hint);const write=()=>{if(!pcs.value&&!kg.value){delete quickRaw[d.key];update(d,'');queueLocalDraft();hint.textContent=''}else if(/^\d+$/.test(pcs.value)&&/^\d+$/.test(kg.value)){delete quickRaw[d.key];update(d,pcs.value+'/'+kg.value);queueLocalDraft();hint.textContent=''}else{quickRaw[d.key]={pcs:pcs.value.slice(0,40),kg:kg.value.slice(0,40)};markEdited();queueLocalDraft();hint.textContent='Đã giữ phần nhập dở trên máy; giá trị cũ chưa thay đổi.'}};if(quickRaw[d.key])hint.textContent='Đã khôi phục phần nhập dở trên máy.';button('Bỏ nhập dở',()=>{delete quickRaw[d.key];pcs.value=m?.[1]||'';kg.value=m?.[2]||'';queueLocalDraft(true);hint.textContent='Giữ nguyên giá trị cũ.'},item);pcs.oninput=kg.oninput=write;if(v&&!m)item.append(el('small','Giá trị đang lưu: '+v));return}
 const controls=el('div',null,'er390-value');item.append(controls);const n=d.type==='textarea'?el('textarea'):input('text','');n.value=formDateDisplay(d,v)??'';bindUppercase(n,d);if(d.type==='number')n.inputMode='numeric';if(d.type==='time')n.inputMode='numeric';field(controls,label,n);if(d.type==='computed'){n.readOnly=true;n.tabIndex=-1;n.dataset.computedKey=d.key;n.title='Giá trị dẫn xuất';return}
 n.oninput=()=>{if(d.type!=='time'){if(unifiedFieldValue(d,n.value)===null){n.setAttribute('aria-invalid','true');return}n.removeAttribute('aria-invalid');update(d,n.value);return}const raw=n.value.trim();if(!raw||/^(NIL|N\/A|\/)$/i.test(raw)){update(d,raw);n.removeAttribute('aria-invalid');return}const m=/^([01]?\d|2[0-3]):?([0-5]\d)$/.exec(raw);if(m){update(d,m[1].padStart(2,'0')+':'+m[2]);n.removeAttribute('aria-invalid')}else n.setAttribute('aria-invalid','true')};if(d.type==='time'){n.placeholder='HHMM / HH:MM';n.onblur=()=>{const raw=n.value.trim();if(!raw||/^(NIL|N\/A|\/)$/i.test(raw))return;const m=/^([01]?\d|2[0-3]):?([0-5]\d)$/.exec(raw);if(m){n.value=m[1].padStart(2,'0')+':'+m[2];update(d,n.value);n.removeAttribute('aria-invalid')}else n.setAttribute('aria-invalid','true')};button('🕒',()=>{const now=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());n.value=now;update(d,now);n.removeAttribute('aria-invalid')},controls).setAttribute('aria-label','Giờ hiện tại · '+label)}
 if(d.type==='time'){bindTimeNext(n,()=>{n.oninput();if(n.getAttribute('aria-invalid')==='true')return false;const v=unifiedFieldValue(d,n.value);if(v===null)return false;n.value=v;return true})}};
 const seen=new Set();for(const k of timeEntryKeys(form(),g.keys)){if(seen.has(k))continue;const d=defs.get(k);if(!d)continue;
 if(d.type==='time'&&/Start$/.test(k)&&g.keys.includes(k.replace(/Start$/,'Finish'))){const other=defs.get(k.replace(/Start$/,'Finish'));const pair=el('section',null,'er390-time-pair');body.append(pair);drawField(d,pair,quickLabel(d));drawField(other,pair,quickLabel(other));seen.add(other.key)}else drawField(d);seen.add(k)}
 }
 syncTimeNext();
 }
 if(quickOpen){renderQuick();quick.showModal()}
 const paperTools=row(host);paperTools.classList.add('er386-paper-tools','er540-paper-tools');
 if(!standalone&&expanded)button('NHẬN ĐỒNG BỘ',openOnlineSync,paperTools);const view=paper(form(),fields,true);
 const bulkFields=[...defs.values()];
 if(bulkPlan(bulkFields,{},'na').length||bulkPlan(bulkFields,{},'tick').length){
  const openBulk=()=>{
   const uid=guard().userId,identity=draftIdentity(),documentId=docId;
   const dlg=el('dialog',null,'er371-dialog er-fast-bulk er549-global');
   document.body.append(dlg);
   dlg.append(el('h3','ĐIỀN DẤU'),el('p','Chỉ điền ô trống phù hợp. TÍCH BOX chỉ tích checklist; NIL/N/A điền dấu và chỉ tích checklist sau khi xác nhận thực tế.'));
   const actions=row(dlg);
   for(const [action,label] of [['tick','✓ TÍCH BOX'],['nil','NIL'],['na','N/A']]){
    const control=button(label,async()=>{
     await assertHandUnlocked(uid,day,flightId);
     if(guard().userId!==uid||draftIdentity()!==identity||docId!==documentId)throw Error('Hồ sơ đã thay đổi.');
     const plan=bulkPlan(bulkFields,fields,action,quickRaw);
     if(!plan.length){msg('Không còn ô trống phù hợp.');return}
     const checks=plan.filter(([,value])=>value===true).length;
     if(action==='tick'){if(checks&&!confirm('Xác nhận đã kiểm tra thực tế '+checks+' mục checklist sẽ được tích?'+(plan.some(([k])=>k==='damageFound')?' TVJ: xác nhận đã kiểm tra, không có hư hỏng/placard không đọc được cần báo cáo; ô giờ để NIL.':'')))return}else if(!confirm('Điền '+label+' vào '+(plan.length-checks)+' ô trống phù hợp?'+(checks?' Xác nhận đã kiểm tra thực tế '+checks+' mục checklist sẽ được tích.':'')+(plan.some(([k])=>k==='damageFound')?' TVJ: xác nhận không có hư hỏng cần báo cáo.':'')))return;
     applyFormPatch(Object.fromEntries(plan),true);
     dlg.close();
     await flushDraft();
     msg(action==='tick'?'Đã tích '+checks+' ô checklist.':'Đã tích '+checks+' ô checklist và điền '+label+' vào '+(plan.length-checks)+' ô trống.');
    },actions);
    control.disabled=!bulkPlan(bulkFields,fields,action,quickRaw).length;
   }
   button('Đóng',()=>dlg.close(),actions);
   dlg.addEventListener('close',()=>dlg.remove(),{once:true});
   dlg.showModal();
  };
  const marksButton=actionIcon(button('ĐIỀN DẤU',openBulk,toolbar),'marks');
  marksButton.setAttribute('aria-haspopup','dialog');
  qb.after(marksButton);
 }
 toolbar.append(storageButton,pdfButton,toggleFull,transferButton,receiveButton);

 if(ULD_PHOTO_FORMS.has(formId)){const count=ULD_PHOTOS.filter(key=>photoValue(fields[key])).length;const photos=button('Ảnh mạc ULD'+(count?' · '+count:''),openUldPhotos,paperTools);photos.setAttribute('aria-haspopup','dialog');}
 const zoom=field(paperTools,'Phóng to mẫu',input('range','100'));zoom.min='100';zoom.max='220';zoom.step='20';zoom.value=viewState?.zoom||'100';bindPaperZoom(zoom,view);
 host.append(view,completeBar);er560DesktopControls(editor,toolbar,moreActions,moreButton,storagePanel,storageTools,completeBar,completeButton,direct,calcButton,transferButton,receiveButton,toggleFull);void handEditorGate(editor,guard().userId,day,flightId);
 }

 function validArchive(p){if(!p||p.schema!==schema||!validDay(p.service_date)||!p.tables||typeof p.tables!=='object'||Array.isArray(p.tables))throw Error('File không đúng schema hồ sơ ngày.');const names=Object.keys(p.tables);if(names.length!==tables.length||tables.some(k=>!Array.isArray(p.tables[k]))||names.some(k=>!tables.includes(k)))throw Error('Thiếu hoặc thừa nhóm dữ liệu nguồn.');for(const k of tables)for(const r of p.tables[k]){if(!r||typeof r!=='object'||Array.isArray(r))throw Error('Bản ghi không hợp lệ: '+k);const d=k==='ops_doorclose_times'?r.flight_date:r.service_date;if(!['ops_staff_norms','ops_minimum_service_norms'].includes(k)&&d!==p.service_date)throw Error('Bản ghi lệch ngày: '+k)}return p}
 function filename(a){const stamp=(a.captured_at||new Date().toISOString()).replace(/[^0-9]/g,'').slice(0,17);return 'SAGS_CXR_'+a.payload.service_date+'_FULL_'+stamp+'_'+(a.id||'import').replace(/[^a-z0-9-]/gi,'').slice(0,36)+'.json'}
 function json(a){return JSON.stringify({...validArchive(a.payload),archive_id:a.id||null,captured_at:a.captured_at||null,source:a.source||'IMPORT'},null,2)}
 function idb(){return new Promise((res,rej)=>{const q=indexedDB.open('sags-manager-archive-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('prefs');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
 async function pref(k,v){const db=await idb();try{return await new Promise((res,rej)=>{const tr=db.transaction('prefs',arguments.length>1?'readwrite':'readonly'),store=tr.objectStore('prefs'),q=arguments.length>1?store.put(v,k):store.get(k);let result;q.onsuccess=()=>result=q.result;tr.oncomplete=()=>res(result);tr.onerror=()=>rej(tr.error)})}finally{db.close()}}
 async function chooseFolder(){guard();if(!window.showDirectoryPicker)throw Error('Dùng Chrome/Edge PC hoặc tải file thủ công.');const handle=await window.showDirectoryPicker({id:'sags-backup',mode:'readwrite'});guard();await localRecord(folderKey(owner),handle);await pref('folder:'+owner,handle);await pref('cursor:'+owner,'1970-01-01T00:00:00Z');msg('Đã chọn thư mục '+handle.name+' cho lịch sử và JSON toàn bộ.');await grantBackupFolder(owner,handle);await syncFolder(true)}
 async function fileSave(a,handle){const name=filename(a);let exists;try{exists=await handle.getFileHandle(name)}catch(e){if(e.name!=='NotFoundError')throw e}const content=json(a);if(exists){const old=await (await exists.getFile()).text();if(old===content)return;throw Error('File cùng tên có nội dung khác; không ghi đè.')}const file=await handle.getFileHandle(name,{create:true}),w=await file.createWritable();try{await w.write(content);await w.close()}catch(e){try{await w.abort()}catch{}throw e}}
 function download(a){const u=URL.createObjectURL(new Blob([json(a)],{type:'application/json'}));const link=el('a');link.href=u;link.download=filename(a);link.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
 async function syncFolder(prompt=false){if(standalone||syncing||!storageAllowed(ctx())||!prompt&&formsActive())return;const c=ctx(),uid=c.userId;syncing=true;try{const handle=await pref('folder:'+uid);if(!handle)return;let permission=await handle.queryPermission({mode:'readwrite'});if(permission!=='granted'&&prompt)permission=await handle.requestPermission({mode:'readwrite'});if(permission!=='granted'){if(prompt)throw Error('Chưa cấp quyền ghi thư mục.');return}const from=await pref('cursor:'+uid)||'1970-01-01T00:00:00Z';const {data,error}=await c.db.from('ops_daily_archive').select('id,captured_at,source,payload').gte('captured_at',from).order('captured_at').order('id').limit(50);if(error)throw error;for(const a of data||[]){if(!storageAllowed(ctx())||ctx().userId!==uid)break;await fileSave(a,handle);await pref('cursor:'+uid,a.captured_at)}if(prompt)msg('Đã đồng bộ file sao lưu về '+handle.name)}catch(e){if(prompt)throw e;console.warn('Sao lưu máy: '+e.message)}finally{syncing=false}}
 async function loadArchives(host){const c=guard(),day0=archiveDay;const {data,error}=await c.db.from('ops_daily_archive').select('id,captured_at,source,content_hash').eq('service_date',day0).order('captured_at',{ascending:false});if(error)throw error;if(!host.isConnected||archiveDay!==day0)return;host.replaceChildren();for(const a of data||[])button(new Date(a.captured_at).toLocaleString('vi-VN')+' · '+a.source,async()=>{const r=await guard().db.from('ops_daily_archive').select('id,captured_at,source,payload').eq('id',a.id).single();if(r.error)throw r.error;validArchive(r.data.payload);archive=r.data;render()},host);if(!data?.length)host.append(el('p','Chưa có bản sao lưu ngày này.'))}
 async function capture(){const c=guard();if(!validDay(archiveDay))throw Error('Ngày không hợp lệ');if(!confirm('Tạo bản lưu dữ liệu nguồn của ngày '+archiveDay+'?'))return;const {data,error}=await c.db.rpc('ops_manager_archive_now',{p_day:archiveDay});if(error)throw error;const r=await c.db.from('ops_daily_archive').select('id,captured_at,source,payload').eq('id',data).single();if(r.error)throw r.error;validArchive(r.data.payload);archive=r.data;render();msg('Đã lưu hồ sơ ngày trên Supabase.');await syncFolder()}
 function archiveViewer(host){if(!archive)return;const a=archive.payload;host.append(el('h3','XEM LỊCH SỬ · '+a.service_date));host.append(el('p','Chỉ đọc – không ghi đè dữ liệu khai thác.'));const bar=row(host);button('Xuất JSON',()=>download(archive),bar);button('Lưu thư mục đã chọn',async()=>{const h=await pref('folder:'+owner);if(!h)throw Error('Chưa chọn thư mục.');if(await h.requestPermission({mode:'readwrite'})!=='granted')throw Error('Chưa cấp quyền ghi.');await fileSave(archive,h);msg('Đã lưu file, không ghi đè.')},bar);
 archiveDayView(host,a.tables,[],a.service_date,owner)}
 async function settings(host){const c=guard();const r=await c.db.from('ops_archive_settings').select('enabled,local_time,last_auto_day').eq('id',1).single();if(r.error)throw r.error;if(!host.isConnected)return;const enabled=input('checkbox','');enabled.checked=r.data.enabled;const time=input('time',r.data.local_time.slice(0,5));field(host,'Tự động sao lưu trên máy chủ',enabled);field(host,'Giờ Việt Nam (ngày hôm sau)',time);host.append(el('p','Ngày tự động gần nhất: '+(r.data.last_auto_day||'chưa có')));if(c.role==='ADMIN')button('Lưu cấu hình',async()=>{const {error}=await guard().db.from('ops_archive_settings').update({enabled:enabled.checked,local_time:time.value,updated_at:new Date().toISOString()}).eq('id',1);if(error)throw error;msg('Đã lưu giờ tự động.')},host);else enabled.disabled=time.disabled=true}
 // Date is activity in Vietnam, separate from service day (night shifts may cross midnight).
 function activityDay(at){const d=new Date(at||'');if(!Number.isFinite(+d))return '';return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}
 function groupWorkedFlights(entries){const groups=new Map();for(const e of entries){const key=JSON.stringify([e.day,e.id]);let g=groups.get(key);if(!g){g={day:e.day,id:e.id,snapshot:e.snapshot,at:e.at,forms:[]};groups.set(key,g)}g.forms.push(e);if(e.at>g.at){g.at=e.at;g.snapshot=e.snapshot||g.snapshot}}return [...groups.values()].sort((a,b)=>b.at.localeCompare(a.at))}
 async function openWorkedForm(e,uid,fromMode='myflights'){
  if(busy||!discard())return;await flushDraft();if(guard().userId!==uid||mode!==fromMode)return;rosterListOpen=false;rosterQuery='';
  requireForm(e.formCode);day=e.day;mode='forms';flightId=e.id;formId=e.formCode;resetDoc();const c=guard(),source=await localRecord(localKey('flights',c.userId,day));flights=(source?.flights||[]).filter(x=>x?.roster_only===true||x?.manual===true||String(x?.id)===e.id).map(x=>({...x,id:String(x.id)}));if(!flights.some(x=>x.id===e.id))flights.push({...e.snapshot,id:e.id,service_date:e.day});flightSource=flights.find(x=>x.id===e.id)?.manual?'manual':'roster';await loadDocs();guard();if(await openHandView(uid,day,flightId)){expanded=true;render();return}openLatestOrNew();await restoreLocalDraft();fillDraftRoutes();await prefillAccountName('',true);await ensureBbbtSerial();expanded=true;await rememberSession();render()
 }
 async function renderMyFlights(host){
 const c=guard(),today=localDay();host.append(el('h2','CHUYẾN ĐÃ LÀM HÔM NAY'),el('p','Hồ sơ trên máy, theo chuyến/ngày. Mở lại để sửa hoặc xuất PDF.'));
 const bar=row(host),range=field(bar,'Phạm vi',select([['today','Đã làm hôm nay'],['all','Tất cả ngày']],'today')),search=field(bar,'Tìm chuyến',input('search','')),filter=field(bar,'Trạng thái',select([['','Tất cả'],['DRAFT','Bản nháp'],['COMPLETED','Hoàn tất'],['PDF','Đã xuất PDF']],''));
 const date=field(bar,'Ngày khai thác',input('date',''));showPendingOnlineSync(host,c);const list=el('div',null,'er394-history');host.append(list);list.textContent='Đang đọc hồ sơ trên thiết bị…';
 await draftWrites;const records=await localHistory(c.userId);if(!host.isConnected||ctx()?.userId!==c.userId||mode!=='myflights')return;
 const cached=new Map(records.filter(([k])=>k[0]==='flights').map(([k,v])=>[k[2],v?.flights||[]]));const items=new Map();
 for(const [k,v] of records){if(!['docs','working'].includes(k[0])||!v||!FORMS.some(f=>f.id===k[4]))continue;const [_,uid,d,id,formCode]=k,key=localKey(d,id,formCode);const entry=items.get(key)||{day:d,id,formCode,rows:[],working:null};if(k[0]==='docs'&&Array.isArray(v))entry.rows=v;if(k[0]==='working')entry.working=v;items.set(key,entry)}
 const entries=[...items.values()].map(e=>{const latest=e.rows.slice().sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))||b.revision-a.revision)[0],w=e.working;const working=w&&(!latest||w.document_id===latest.document_id&&w.revision===latest.revision);const snapshot=(working?w.flight:null)||latest?.payload?.flight||(cached.get(e.day)||[]).find(f=>String(f.id)===String(e.id));return {...e,latest,working,snapshot,serial:working?w.fields?.bbbtSerial:latest?.payload?.fields?.bbbtSerial,completed:working?!!w.completed_at:!!latest?.payload?.completed_at,exported:working?!!w.exported_at:!!latest?.payload?.exported_at,at:working?w.at:latest?.created_at||''}}).filter(e=>e.working||e.latest).sort((a,b)=>b.at.localeCompare(a.at));
 const draw=()=>{
  list.replaceChildren();const q=search.value.trim().toUpperCase();const visible=entries.filter(e=>{const x=e.snapshot||{};return (range.value==='all'||activityDay(e.at)===today)&&(!date.value||e.day===date.value)&&(!q||[e.id,e.day,x.arrival,x.departure,x.aircraft_reg,x.arrival_route,x.departure_route,e.serial].join(' ').toUpperCase().includes(q))&&(!filter.value||(filter.value==='PDF'?e.exported:filter.value==='COMPLETED'?e.completed:!e.completed))});
  const groups=groupWorkedFlights(visible);list.append(el('p',groups.length+' chuyến · '+visible.length+' biểu mẫu','er524-count'));
  if(!groups.length){list.append(el('p','Không có hồ sơ phù hợp. Chọn Tất cả ngày để xem lịch sử.'));return}
  for(const g of groups){const x=g.snapshot||{},card=el('article',null,'er394-flight er524-group');card.dataset.flightId=g.id;list.append(card);
   card.append(el('strong',[x.arrival,x.departure].filter(Boolean).join(' / ')||g.id),el('span',g.day+' · '+[x.aircraft_reg,x.arrival_route,x.departure_route].filter(Boolean).join(' · ')),el('small',g.forms.length+' biểu mẫu · cập nhật '+new Date(g.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})));
   if(x.manual)card.append(el('small','CHUYẾN TẠO THỦ CÔNG'));
   const details=el('div',null,'er524-forms');card.append(details);
   for(const e of g.forms){const code=FORMS.find(f=>f.id===e.formCode)?.code||e.formCode,formRow=el('div',null,'er524-form');formRow.dataset.form=e.formCode;details.append(formRow);
    const info=el('div',null,'er524-form-info');formRow.append(info);info.append(el('strong',code),el('small',(e.completed?'HOÀN TẤT':'BẢN NHÁP')+(e.exported?' · ĐÃ XUẤT PDF':'')+(e.latest?' · Lần '+e.latest.revision:'')+(e.serial?' · SERI '+e.serial:'')));
    const check=e.latest?.payload?.form_check;if(e.exported&&check){info.append(el('small',(check.status==='DRAFT'?'PDF NHÁP':check.status==='REVIEWED'?'PDF ĐÃ XÁC NHẬN':'PDF ĐÃ KIỂM TRA')+' · '+check.scope))}
    button('MỞ / CHỈNH SỬA',()=>openWorkedForm(e,c.userId),formRow).setAttribute('aria-label','MỞ / CHỈNH SỬA '+code)
   }
  }
 };search.oninput=date.onchange=filter.onchange=range.onchange=draw;draw()
 }

 function renderArchive(host){host.append(el('p','Tự sao lưu trên Supabase kể cả khi đóng web. Sao chép file vào thư mục máy tính khi web mở, đăng nhập và đã cấp quyền.'));const bar=row(host);const d=field(bar,'Ngày hồ sơ',input('date',archiveDay));d.onchange=()=>{archiveDay=d.value;archive=null;render()};button('SAO LƯU NGAY',capture,bar);button('Chọn thư mục máy tính',chooseFolder,bar);button('Đồng bộ về máy',()=>syncFolder(true),bar);const file=input('file','');file.accept='.json,application/json';field(bar,'Nhập file lịch sử',file);file.onchange=async()=>{try{const f=file.files[0];if(!f)return;if(f.size>100*1024*1024)throw Error('File vượt 100 MB.');const p=validArchive(JSON.parse(await f.text()));archive={id:typeof p.archive_id==='string'?p.archive_id:null,captured_at:typeof p.captured_at==='string'?p.captured_at:null,source:'IMPORT',payload:{schema:p.schema,service_date:p.service_date,tables:p.tables}};archiveDay=p.service_date;render();msg('Đã nhập hồ sơ chỉ đọc.')}catch(e){msg(e.message,true)}};const s=el('div',null,'er371-row');host.append(s);settings(s).catch(e=>msg(e.message,true));const list=el('div',null,'er371-row');host.append(list);loadArchives(list).catch(e=>msg(e.message,true));archiveViewer(host)}
 let storageMode='backup',needsFlightLoad=false;
 function enter(selected){entered=true;if(!standalone&&validDay(selected)&&day!==selected){void changeOperationDay(selected,true).catch(e=>msg(e.message,true));}else render();const c=ctx(),d=day;if(c&&formAllowed(c)&&!standalone)void rememberedAccountName(c).catch(e=>msg('Chưa lưu được FULL NAME: '+e.message,true));if(c&&formAllowed(c)&&!standalone)void localRecord(localKey('flights',c.userId,d)).then(cached=>{if(cached)void autoPrepareOffline(c,d)}).catch(()=>{});void Promise.resolve(navigator.storage?.persisted?.()).then(v=>{storageDurable=v;const n=$('er500Durability');if(n)n.textContent=v?'Bộ nhớ được bảo vệ chống tự dọn dẹp. Vẫn cần sao lưu JSON.':'Trình duyệt chưa bảo đảm lưu trữ bền vững. Nên xuất JSON định kỳ.'}).catch(()=>{})}
 async function refresh(){if(busy)return false;const c=guard();if(!standalone&&validDay(c.selectedDay)&&c.selectedDay!==day)return changeOperationDay(c.selectedDay);if(!discard())return false;await loadFlights();return true}
 function render(){const host=$('v300Page');if(!host||!authorized()||(!standalone&&host.dataset.v370Mode&&!['ereport','data-storage'].includes(host.dataset.v370Mode)))return;const c=ctx(),storage=!standalone&&host.dataset.v370Mode==='data-storage';if(owner!==c.userId){rosterEditorViews.clear();decodedSignatures.clear();backupStatus='';calcExpr='';owner=c.userId;mode='forms';flightSource='roster';showAllRoster=false;rosterQuery='';rosterListOpen=false;day=standalone?(validDay(c.day)?c.day:localDay()):(validDay(c.selectedDay)?c.selectedDay:localDay());lastStatus='';lastBad=false;archiveDay=prev();flightId='';flights=[];docs=[];archive=null;resetDoc();storageMode='backup';needsFlightLoad=true}if(!storage&&needsFlightLoad){needsFlightLoad=false;Promise.resolve().then(()=>resumeSession(!standalone)).catch(e=>msg(e.message,true))}const viewState=mode==='forms'&&!storage?(captureEditorView(host)||rosterEditorViews.get(editorViewKey())||null):null;er560Cleanup?.();er560Cleanup=null;er587RosterCleanup?.();er587RosterCleanup=null;stopSharedPages();host.replaceChildren();const panel=el('section',null,'v300-card er371 er386 er554-chrome');host.append(panel);const nav=row(panel);nav.classList.add('er401-nav');if(!standalone&&!storage&&root.SagsWorkspaceV300?.go){const back=button('‹ VỀ MANAGER',()=>root.SagsWorkspaceV300.go('home-dashboard'),nav);back.classList.add('er599-manager-back')}const tab=(full,short,action,active)=>{const b=button('',action,nav);b.setAttribute('aria-label',full);if(active)b.setAttribute('aria-current','page');b.append(el('span',full,'er401-label-full'),el('span',short,'er401-label-short'));return b};if(storage){tab('SAO LƯU TOÀN BỘ','Xuất / lưu JSON',()=>{storageMode='backup';render()},storageMode==='backup');tab('SAO LƯU / XEM LỊCH SỬ','Lịch sử máy chủ',()=>{storageMode='archive';render()},storageMode==='archive')}else{tab('E-REPORT · 7 MẪU','MY FLIGHT',()=>changeMode('forms'),mode==='forms');tab('CHUYẾN ĐÃ LÀM HÔM NAY','Đã làm',()=>changeMode('myflights'),mode==='myflights');if(standalone){tab('SAO LƯU LOCAL','Sao lưu',()=>changeMode('backup'),mode==='backup');tab('KHÓA LỐI MỞ OFFLINE','Khóa offline',closeOffline,false)}}const m=el('p');m.id='er371Msg';m.setAttribute('role','status');panel.append(m);if(lastStatus){m.textContent=lastStatus;m.dataset.bad=String(lastBad);m.style.color=lastBad?'#b42318':'#166534'}if(storage){if(storageMode==='backup')renderBackupSettings(panel).catch(e=>msg(e.message,true));else renderArchive(panel)}else if(mode==='forms'){renderForms(panel,viewState);restoreEditorView(host,viewState);}else if(mode==='myflights')renderMyFlights(panel).catch(e=>msg(e.message,true));else if(mode==='backup')renderBackupSettings(panel).catch(e=>msg(e.message,true));else renderArchive(panel);startLocalBackup()}
 async function revokeOfflineFor(uid){const p=await localRecord(localKey('offline-profile'));if(p?.userId===uid)await localRecord(localKey('offline-profile'),null)}
 function start(){startLocalBackup();if(standalone)return;const check=checkBbbtAtLogin();const c=ctx();if(formAllowed(c))scheduleRosterWarm(c,true);if(storageAllowed(c)&&!timer){timer=setInterval(()=>syncFolder(),120000);syncFolder()}return check}
 function lifecycleSave(){if(!busy&&formsActive()&&docId&&flightId&&ctx()?.userId===owner)void flushDraft(true).catch(e=>msg(e.message,true))}
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')lifecycleSave()});
 root.addEventListener('pagehide',lifecycleSave);
 root.addEventListener('online',()=>{if(!standalone&&formAllowed(ctx()))void checkBbbtAtLogin()});
 root.addEventListener('beforeunload',e=>{if(pendingDraft||saveState.phase==='error'){e.preventDefault();e.returnValue=''}});
 root.SagsEreportV371={renderPaperPreview:(f,values)=>paper(f,values,false),parseDailyRoster,smartFormCheck,smartFormScope,smartFdsFlight,archiveTest:{archiveReadDb,archiveDates,archiveDayView,lanMerge,handNormalize,handName},render,start,busy:()=>busy,canAutoReload:()=>!busy&&!moreOpen&&!pendingDraft&&!activePopup&&saveState.phase!=='error'&&!syncing&&!backupRunning&&!lanRunning&&!offlinePreparing&&!prepareSession,canLeave:()=>{rememberEditorView();return discard()},syncFolder,openOffline,enter,refresh,revokeOfflineFor,clearCbtt};
})(window);

