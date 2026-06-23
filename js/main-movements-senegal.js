// --------------------------------------------------
// PART 1: BASE MAP
// --------------------------------------------------

var map = L.map("map", {
    center: [14.5, -14.5],   // Senegal center
    zoom: 7
});

var esri = L.esri.basemapLayer("DarkGray");
esri.addTo(map);

L.control.scale({
    imperial: false,
    position: "bottomright"
}).addTo(map);


// --------------------------------------------------
// PART 2: CHOOSE FLOW METRIC
// --------------------------------------------------

// Change this to:
// "departures"
// "returns"
// "migrant_stock"
var FLOW_FIELD = "migrant_stock";


// --------------------------------------------------
// PART 3: LOAD GEOJSON AND CREATE FLOW MAP
// --------------------------------------------------

fetch("data/top_flows.geojson")
    .then(response => response.json())
    .then(function(geoJsonFeatureCollection) {

        var flowmapLayer = L.canvasFlowmapLayer(geoJsonFeatureCollection, {
            originAndDestinationFieldIds: {
                originUniqueIdField: "norm_spatial_id_origin",
                originGeometry: {
                    x: "origin_lon",
                    y: "origin_lat"
                },
                destinationUniqueIdField: "norm_spatial_id_destination",
                destinationGeometry: {
                    x: "dest_lon",
                    y: "dest_lat"
                }
            },

            canvasBezierStyle: {
                type: "classBreaks",
                field: FLOW_FIELD,

                classBreakInfos: [
                    {
                        classMinValue: 0,
                        classMaxValue: 50000,
                        symbol: {
                            strokeStyle: "#fee8c8",
                            lineWidth: 0.8,
                            lineCap: "round",
                            shadowColor: "#fee8c8",
                            shadowBlur: 1.5
                        }
                    },
                    {
                        classMinValue: 50000,
                        classMaxValue: 150000,
                        symbol: {
                            strokeStyle: "#fdbb84",
                            lineWidth: 2,
                            lineCap: "round",
                            shadowColor: "#fdbb84",
                            shadowBlur: 2.0
                        }
                    },
                    {
                        classMinValue: 150000,
                        classMaxValue: 100000000,
                        symbol: {
                            strokeStyle: "#e34a33",
                            lineWidth: 4,
                            lineCap: "round",
                            shadowColor: "#e34a33",
                            shadowBlur: 2.5
                        }
                    }
                ],

                defaultSymbol: {
                    strokeStyle: "#cccccc",
                    lineWidth: 0.5,
                    lineCap: "round",
                    shadowColor: "#cccccc",
                    shadowBlur: 1.0
                }
            },

            pathDisplayMode: "selection",
            animationStarted: true,
            animationEasingFamily: "Cubic",
            animationEasingType: "In",
            animationDuration: 2000
        }).addTo(map);


        // --------------------------------------------------
        // PART 4: SHOW FLOWS ON HOVER
        // --------------------------------------------------

        flowmapLayer.on("mouseover", function(e) {
            if (e.sharedOriginFeatures.length) {
                flowmapLayer.selectFeaturesForPathDisplay(
                    e.sharedOriginFeatures,
                    "SELECTION_NEW"
                );
            }

            if (e.sharedDestinationFeatures.length) {
                flowmapLayer.selectFeaturesForPathDisplay(
                    e.sharedDestinationFeatures,
                    "SELECTION_NEW"
                );
            }
        });


        // --------------------------------------------------
        // PART 5: POPUPS FOR EACH FLOW
        // --------------------------------------------------

        L.geoJson(geoJsonFeatureCollection, {
            pointToLayer: function(feature, latlng) {
                return L.circleMarker(latlng, {
                    radius: 4,
                    color: "#ffffff",
                    fillColor: "#e34a33",
                    fillOpacity: 0.8,
                    weight: 1
                });
            },

            onEachFeature: function(feature, layer) {
                var p = feature.properties;

                var popupText =
                    "<b>" + p.origin_name + " → " + p.destination_name + "</b><br>" +
                    "Departures: " + Math.round(p.departures).toLocaleString() + "<br>" +
                    "Returns: " + Math.round(p.returns).toLocaleString() + "<br>" +
                    "Migrant stock: " + Math.round(p.migrant_stock).toLocaleString();

                layer.bindPopup(popupText);
            }
        }).addTo(map);


        // --------------------------------------------------
        // PART 6: OPTIONAL DEFAULT SELECTION
        // --------------------------------------------------

        // Example: show all flows starting from Dakar
        // Change "city-006" to any origin ID you want.
        flowmapLayer.selectFeaturesForPathDisplayById(
            "norm_spatial_id_origin",
            "city-006",
            true,
            "SELECTION_NEW"
        );


        // --------------------------------------------------
        // PART 7: ADD LEGEND
        // --------------------------------------------------

        addLegend(FLOW_FIELD);

    });


// --------------------------------------------------
// PART 8: LEGEND FUNCTION
// --------------------------------------------------

function getColor(d) {
    return d > 150000 ? "#e34a33" :
           d > 50000  ? "#fdbb84" :
                        "#fee8c8";
}

function addLegend(flowField) {
    var legend = L.control({
        position: "bottomright"
    });

    legend.onAdd = function(map) {
        var div = L.DomUtil.create("div", "info legend");
        var grades = [0, 50000, 150000];

        div.innerHTML += "<b>" + flowField.replace("_", " ") + "</b><br>";

        for (var i = 0; i < grades.length; i++) {
            div.innerHTML +=
                '<i class="line" style="background:' +
                getColor(grades[i] + 1) +
                '"></i> ' +
                grades[i].toLocaleString() +
                (grades[i + 1] ? "&ndash;" + grades[i + 1].toLocaleString() + "<br>" : "+");
        }

        return div;
    };

    legend.addTo(map);
}