/* Tracks a small inventory. */
`timescale 1ns / 1ps
`default_nettype none
`include "definitions.vh"
`define WIDTH 8
`define MAX(a, b) ((a) > (b) ? (a) : (b))
`undef UNUSED
`ifdef SIMULATION
`elsif SYNTHESIS
`else
`endif
`ifndef GUARD
`endif

// Literals: every number and string form.
module shelf #(
    parameter WIDTH = 8,
    parameter signed [3:0] DEPTH = 4'sd5
) (
    input  wire             clk, rst_n,
    input  wire [WIDTH-1:0] data_in,
    output reg  [WIDTH-1:0] data_out,
    inout  tri              bus
);
    localparam BINARY = 8'b1010_x0z1, OCTAL = 6'o17, HEX = 16'hFF_FF, DECIMAL = 32'd42, REAL = 3.14, SMALL = 1.5e3, EXPONENT = 6.02e+23;
    parameter LOW = 0;
    reg [7:0] memory [0:255];
    integer i; real price; time now; realtime later; genvar g; event restocked;
    supply0 gnd; supply1 vcc; tri0 a; tri1 b; triand c; trior d; wand e; wor f; trireg h;
    wire signed [7:0] sum = data_in + 8'd1;
    defparam unit.WIDTH = 4;

    assign #5 bus = rst_n ? data_in[0] : 1'bz;
    and #(1, 2) (o, x, y); nand n1(o, x, y); or (o, x, y); nor (o, x, y); xor (o, x, y); xnor (o, x, y);
    buf (o, x); not (o, x); bufif0 (o, x, y); bufif1 (o, x, y); notif0 (o, x, y); notif1 (o, x, y);
    nmos (o, x, y); pmos (o, x, y); cmos (o, x, y, z); tran (x, y); pullup (o); pulldown (o);

    child #(.WIDTH(4)) unit (.clk(clk), .data(data_in[3:0]), .open());

    always @(posedge clk or negedge rst_n) begin : main
        if (!rst_n) data_out <= {WIDTH{1'b0}};
        else if (data_in == 8'd3 && sum !== 8'bx || data_in != 0) data_out <= {data_in[3:0], ~data_in[7:4]};
        else data_out <= (sum << 2) | (sum >>> 1) & (sum ^ 8'hF) + sum * 2 / 3 - sum % 4;
    end
    always @(*) begin
        case (data_in) 8'd0: price = 1.5; default: price = -0.5; endcase
        casex (data_in) 8'b1xxx_xxxx: ; endcase
        casez (data_in) 8'b1???_????: ; endcase
    end

    generate
        for (g = 0; g < 4; g = g + 1) begin : row
            if (g >= 2) assign e = &data_in; else assign e = ~|data_in;
        end
    endgenerate

    function automatic [7:0] double(input [7:0] value);
        double = value <= 8'd100 ? value << 1 : 8'hFF;
    endfunction
    task restock(input integer amount);
        begin repeat (amount) @(posedge clk); -> restocked; disable main; end
    endtask

    initial begin
        $display("tab\t quote\" %0d %h %b %s %t\n", data_in, sum, 1'b1, "text", $time);
        $monitor("%d", data_out); $write("x"); $strobe("y"); $dumpfile("wave.vcd"); $dumpvars(0, shelf);
        $readmemh("memory.hex", memory); i = $fopen("log.txt"); $fdisplay(i, "x"); $fclose(i);
        i = $random % 10; i = $dist_uniform(i, 0, 9); $q_initialize(i, 1, 2, i); i = $signed(sum) + $rtoi(1.5);
        $async$and$array(memory, sum, data_out); $countdrivers(bus);
        fork #10 now = 1; #(5.5) wait (rst_n); join
        forever begin #5 now = ~now; if ($realtime > 100) $finish; end
        while (i > 0) i = i - 1;
        force bus = 1; release bus; assign data_out = 0; deassign data_out; $stop;
    end
    specify
        specparam delay = 1;
        (clk => data_out) = (1, 2);
        $setup(data_in, posedge clk, 1);
    endspecify
endmodule

primitive latch(output reg q, input d);
    table 0 : ? : 0; 1 : ? : 1; endtable
endprimitive
`resetall
